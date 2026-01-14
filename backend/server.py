from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.security import HTTPBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional
from datetime import datetime, timezone

from models import (
    User, UserCreate, UserResponse, LoginRequest, LoginResponse,
    Chiller, ChillerCreate, Pump, PumpCreate, CoolingTower, CoolingTowerCreate,
    RatedData, RatedDataCreate, WeatherBinData, WeatherBinDataCreate,
    Project, ProjectCreate, DashboardKPIs, AIInsightRequest, AIInsightResponse
)
from auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_user, get_current_active_user, require_admin
)
from calculations import ChillerCalculations, CoolingTowerCalculations, PlantCalculations
from ai_insights import AIInsightsService
from excel_handler import ExcelUploadHandler

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Initialize services
ai_service = AIInsightsService()
excel_handler = ExcelUploadHandler()

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate, current_user: dict = Depends(require_admin)):
    """Register new user (admin only, max 20 users)"""
    # Check user count limit
    user_count = await db.users.count_documents({})
    if user_count >= 20:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum user limit (20) reached"
        )
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create user
    user = User(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        role=user_data.role
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    return UserResponse(**user.model_dump())

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    """User login"""
    user = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    
    if not user or not verify_password(login_data.password, user['hashed_password']):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    if not user.get('is_active', True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    # Create access token
    access_token = create_access_token(
        data={"sub": user['id'], "email": user['email'], "role": user['role']}
    )
    
    user_response = UserResponse(
        id=user['id'],
        email=user['email'],
        role=user['role'],
        created_at=datetime.fromisoformat(user['created_at']),
        is_active=user.get('is_active', True)
    )
    
    return LoginResponse(access_token=access_token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_active_user)):
    """Get current user info"""
    user = await db.users.find_one({"id": current_user['sub']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(
        id=user['id'],
        email=user['email'],
        role=user['role'],
        created_at=datetime.fromisoformat(user['created_at']),
        is_active=user.get('is_active', True)
    )

@api_router.get("/auth/users", response_model=List[UserResponse])
async def list_users(current_user: dict = Depends(require_admin)):
    """List all users (admin only)"""
    users = await db.users.find({}, {"_id": 0, "hashed_password": 0}).to_list(100)
    return [UserResponse(
        id=u['id'],
        email=u['email'],
        role=u['role'],
        created_at=datetime.fromisoformat(u['created_at']),
        is_active=u.get('is_active', True)
    ) for u in users]

# ==================== PROJECT ENDPOINTS ====================

@api_router.post("/projects", response_model=Project)
async def create_project(project_data: ProjectCreate, current_user: dict = Depends(get_current_active_user)):
    """Create new project"""
    project = Project(
        user_id=current_user['sub'],
        **project_data.model_dump()
    )
    
    project_dict = project.model_dump()
    project_dict['created_at'] = project_dict['created_at'].isoformat()
    project_dict['updated_at'] = project_dict['updated_at'].isoformat()
    
    await db.projects.insert_one(project_dict)
    
    return project

@api_router.get("/projects", response_model=List[Project])
async def list_projects(current_user: dict = Depends(get_current_active_user)):
    """List user's projects"""
    projects = await db.projects.find({"user_id": current_user['sub']}, {"_id": 0}).to_list(100)
    
    for p in projects:
        p['created_at'] = datetime.fromisoformat(p['created_at'])
        p['updated_at'] = datetime.fromisoformat(p['updated_at'])
    
    return projects

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str, current_user: dict = Depends(get_current_active_user)):
    """Get project details"""
    project = await db.projects.find_one({"id": project_id, "user_id": current_user['sub']}, {"_id": 0})
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project['created_at'] = datetime.fromisoformat(project['created_at'])
    project['updated_at'] = datetime.fromisoformat(project['updated_at'])
    
    return Project(**project)

# ==================== CHILLER ENDPOINTS ====================

@api_router.post("/chillers", response_model=Chiller)
async def create_chiller(chiller_data: ChillerCreate, current_user: dict = Depends(get_current_active_user)):
    """Create new chiller"""
    # Calculate metrics
    metrics = ChillerCalculations.calculate_chiller_metrics(chiller_data.model_dump())
    
    chiller = Chiller(
        user_id=current_user['sub'],
        **chiller_data.model_dump(),
        cooling_capacity=metrics['cooling_capacity'],
        cop=metrics['cop'],
        kw_per_tr=metrics['kw_per_tr']
    )
    
    chiller_dict = chiller.model_dump()
    chiller_dict['created_at'] = chiller_dict['created_at'].isoformat()
    chiller_dict['updated_at'] = chiller_dict['updated_at'].isoformat()
    chiller_dict['evaporator'] = dict(chiller_dict['evaporator'])
    chiller_dict['condenser'] = dict(chiller_dict['condenser'])
    chiller_dict['compressor'] = dict(chiller_dict['compressor'])
    
    await db.chillers.insert_one(chiller_dict)
    
    return chiller

@api_router.get("/chillers", response_model=List[Chiller])
async def list_chillers(project_id: Optional[str] = None, current_user: dict = Depends(get_current_active_user)):
    """List user's chillers"""
    query = {"user_id": current_user['sub']}
    if project_id:
        query["project_id"] = project_id
    
    chillers = await db.chillers.find(query, {"_id": 0}).to_list(100)
    
    for c in chillers:
        c['created_at'] = datetime.fromisoformat(c['created_at'])
        c['updated_at'] = datetime.fromisoformat(c['updated_at'])
    
    return chillers

@api_router.put("/chillers/{chiller_id}", response_model=Chiller)
async def update_chiller(chiller_id: str, chiller_data: ChillerCreate, current_user: dict = Depends(get_current_active_user)):
    """Update chiller"""
    # Recalculate metrics
    metrics = ChillerCalculations.calculate_chiller_metrics(chiller_data.model_dump())
    
    update_dict = chiller_data.model_dump()
    update_dict['cooling_capacity'] = metrics['cooling_capacity']
    update_dict['cop'] = metrics['cop']
    update_dict['kw_per_tr'] = metrics['kw_per_tr']
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    update_dict['evaporator'] = dict(update_dict['evaporator'])
    update_dict['condenser'] = dict(update_dict['condenser'])
    update_dict['compressor'] = dict(update_dict['compressor'])
    
    result = await db.chillers.update_one(
        {"id": chiller_id, "user_id": current_user['sub']},
        {"$set": update_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Chiller not found")
    
    chiller = await db.chillers.find_one({"id": chiller_id}, {"_id": 0})
    chiller['created_at'] = datetime.fromisoformat(chiller['created_at'])
    chiller['updated_at'] = datetime.fromisoformat(chiller['updated_at'])
    
    return Chiller(**chiller)

@api_router.delete("/chillers/{chiller_id}")
async def delete_chiller(chiller_id: str, current_user: dict = Depends(get_current_active_user)):
    """Delete chiller"""
    result = await db.chillers.delete_one({"id": chiller_id, "user_id": current_user['sub']})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Chiller not found")
    
    return {"message": "Chiller deleted successfully"}

# ==================== PUMP ENDPOINTS ====================

@api_router.post("/pumps", response_model=Pump)
async def create_pump(pump_data: PumpCreate, current_user: dict = Depends(get_current_active_user)):
    """Create new pump"""
    pump = Pump(
        user_id=current_user['sub'],
        **pump_data.model_dump()
    )
    
    pump_dict = pump.model_dump()
    pump_dict['created_at'] = pump_dict['created_at'].isoformat()
    pump_dict['updated_at'] = pump_dict['updated_at'].isoformat()
    
    await db.pumps.insert_one(pump_dict)
    
    return pump

@api_router.get("/pumps", response_model=List[Pump])
async def list_pumps(project_id: Optional[str] = None, current_user: dict = Depends(get_current_active_user)):
    """List user's pumps"""
    query = {"user_id": current_user['sub']}
    if project_id:
        query["project_id"] = project_id
    
    pumps = await db.pumps.find(query, {"_id": 0}).to_list(100)
    
    for p in pumps:
        p['created_at'] = datetime.fromisoformat(p['created_at'])
        p['updated_at'] = datetime.fromisoformat(p['updated_at'])
    
    return pumps

@api_router.delete("/pumps/{pump_id}")
async def delete_pump(pump_id: str, current_user: dict = Depends(get_current_active_user)):
    """Delete pump"""
    result = await db.pumps.delete_one({"id": pump_id, "user_id": current_user['sub']})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Pump not found")
    
    return {"message": "Pump deleted successfully"}

# ==================== COOLING TOWER ENDPOINTS ====================

@api_router.post("/cooling-towers", response_model=CoolingTower)
async def create_cooling_tower(tower_data: CoolingTowerCreate, current_user: dict = Depends(get_current_active_user)):
    """Create new cooling tower"""
    # Calculate metrics
    heat_rejection = CoolingTowerCalculations.calculate_heat_rejection(
        tower_data.water_flow, tower_data.inlet_temp, tower_data.outlet_temp
    )
    efficiency = CoolingTowerCalculations.calculate_efficiency(heat_rejection, tower_data.fan_power)
    
    tower = CoolingTower(
        user_id=current_user['sub'],
        **tower_data.model_dump(),
        heat_rejection=heat_rejection,
        efficiency=efficiency
    )
    
    tower_dict = tower.model_dump()
    tower_dict['created_at'] = tower_dict['created_at'].isoformat()
    tower_dict['updated_at'] = tower_dict['updated_at'].isoformat()
    
    await db.cooling_towers.insert_one(tower_dict)
    
    return tower

@api_router.get("/cooling-towers", response_model=List[CoolingTower])
async def list_cooling_towers(project_id: Optional[str] = None, current_user: dict = Depends(get_current_active_user)):
    """List user's cooling towers"""
    query = {"user_id": current_user['sub']}
    if project_id:
        query["project_id"] = project_id
    
    towers = await db.cooling_towers.find(query, {"_id": 0}).to_list(100)
    
    for t in towers:
        t['created_at'] = datetime.fromisoformat(t['created_at'])
        t['updated_at'] = datetime.fromisoformat(t['updated_at'])
    
    return towers

@api_router.delete("/cooling-towers/{tower_id}")
async def delete_cooling_tower(tower_id: str, current_user: dict = Depends(get_current_active_user)):
    """Delete cooling tower"""
    result = await db.cooling_towers.delete_one({"id": tower_id, "user_id": current_user['sub']})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cooling tower not found")
    
    return {"message": "Cooling tower deleted successfully"}

# ==================== RATED DATA ENDPOINTS ====================

@api_router.post("/rated-data", response_model=RatedData)
async def create_rated_data(rated_data: RatedDataCreate, current_user: dict = Depends(get_current_active_user)):
    """Create rated data for equipment"""
    rated = RatedData(
        user_id=current_user['sub'],
        **rated_data.model_dump()
    )
    
    rated_dict = rated.model_dump()
    rated_dict['created_at'] = rated_dict['created_at'].isoformat()
    
    await db.rated_data.insert_one(rated_dict)
    
    return rated

@api_router.get("/rated-data/{equipment_id}", response_model=RatedData)
async def get_rated_data(equipment_id: str, current_user: dict = Depends(get_current_active_user)):
    """Get rated data for equipment"""
    rated = await db.rated_data.find_one(
        {"equipment_id": equipment_id, "user_id": current_user['sub']},
        {"_id": 0}
    )
    
    if not rated:
        raise HTTPException(status_code=404, detail="Rated data not found")
    
    rated['created_at'] = datetime.fromisoformat(rated['created_at'])
    
    return RatedData(**rated)

# ==================== WEATHER BIN DATA ENDPOINTS ====================

@api_router.post("/weather-bin", response_model=WeatherBinData)
async def create_weather_bin(bin_data: WeatherBinDataCreate, current_user: dict = Depends(get_current_active_user)):
    """Create weather bin data"""
    weather = WeatherBinData(
        user_id=current_user['sub'],
        **bin_data.model_dump()
    )
    
    weather_dict = weather.model_dump()
    weather_dict['created_at'] = weather_dict['created_at'].isoformat()
    
    await db.weather_bin.insert_one(weather_dict)
    
    return weather

@api_router.get("/weather-bin", response_model=List[WeatherBinData])
async def list_weather_bin(project_id: str, current_user: dict = Depends(get_current_active_user)):
    """List weather bin data for project"""
    weather_data = await db.weather_bin.find(
        {"project_id": project_id, "user_id": current_user['sub']},
        {"_id": 0}
    ).to_list(100)
    
    for w in weather_data:
        w['created_at'] = datetime.fromisoformat(w['created_at'])
    
    return weather_data

# ==================== DASHBOARD KPI ENDPOINTS ====================

@api_router.get("/kpis/{project_id}", response_model=DashboardKPIs)
async def get_dashboard_kpis(project_id: str, current_user: dict = Depends(get_current_active_user)):
    """Calculate and return dashboard KPIs"""
    # Get project
    project = await db.projects.find_one({"id": project_id, "user_id": current_user['sub']}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get all equipment for project
    chillers = await db.chillers.find({"project_id": project_id, "user_id": current_user['sub']}, {"_id": 0}).to_list(100)
    pumps = await db.pumps.find({"project_id": project_id, "user_id": current_user['sub']}, {"_id": 0}).to_list(100)
    towers = await db.cooling_towers.find({"project_id": project_id, "user_id": current_user['sub']}, {"_id": 0}).to_list(100)
    
    # Calculate totals
    total_chiller_power = sum(c['compressor']['input_power'] for c in chillers)
    total_pump_power = sum(p['pump_power'] for p in pumps)
    total_ct_power = sum(t['fan_power'] for t in towers)
    total_cooling_capacity = sum(c.get('cooling_capacity', 0) for c in chillers)
    
    # Calculate plant kW/TR
    plant_kw_per_tr = None
    if total_cooling_capacity > 0:
        plant_kw_per_tr = PlantCalculations.calculate_plant_kw_per_tr(
            total_chiller_power, total_pump_power, total_ct_power, total_cooling_capacity
        )
    
    # Calculate energy consumption (assuming 8760 hours per year)
    total_power = total_chiller_power + total_pump_power + total_ct_power
    total_energy_consumption = total_power * 8760  # kWh/year
    
    # Calculate efficiency vs baseline
    plant_efficiency = None
    cost_savings = None
    co2_reduction = None
    equivalent_trees = None
    
    if project.get('baseline_energy'):
        energy_saved = project['baseline_energy'] - total_energy_consumption
        if project['baseline_energy'] > 0:
            plant_efficiency = (energy_saved / project['baseline_energy']) * 100
        
        if project.get('baseline_cost') and energy_saved > 0:
            cost_savings = (energy_saved / project['baseline_energy']) * project['baseline_cost']
        
        if energy_saved > 0:
            co2_reduction = PlantCalculations.calculate_co2_reduction(energy_saved, project.get('co2_factor', 0.5))
            equivalent_trees = PlantCalculations.calculate_equivalent_trees(co2_reduction)
    
    return DashboardKPIs(
        project_id=project_id,
        total_chillers=len(chillers),
        total_pumps=len(pumps),
        total_cooling_towers=len(towers),
        average_kw_per_tr=plant_kw_per_tr,
        total_energy_consumption=total_energy_consumption,
        plant_efficiency=plant_efficiency,
        cost_savings=cost_savings,
        co2_reduction=co2_reduction,
        equivalent_trees=equivalent_trees
    )

# ==================== EXCEL UPLOAD ENDPOINTS ====================

@api_router.post("/upload/chillers")
async def upload_chiller_excel(
    file: UploadFile = File(...),
    project_id: str = Form(...),
    current_user: dict = Depends(get_current_active_user)
):
    """Upload chiller data from Excel"""
    chillers_data = await excel_handler.parse_chiller_excel(file)
    
    created_chillers = []
    for chiller_data in chillers_data:
        chiller_create = ChillerCreate(**chiller_data, project_id=project_id)
        
        # Calculate metrics
        metrics = ChillerCalculations.calculate_chiller_metrics(chiller_data)
        
        chiller = Chiller(
            user_id=current_user['sub'],
            **chiller_create.model_dump(),
            cooling_capacity=metrics['cooling_capacity'],
            cop=metrics['cop'],
            kw_per_tr=metrics['kw_per_tr']
        )
        
        chiller_dict = chiller.model_dump()
        chiller_dict['created_at'] = chiller_dict['created_at'].isoformat()
        chiller_dict['updated_at'] = chiller_dict['updated_at'].isoformat()
        chiller_dict['evaporator'] = dict(chiller_dict['evaporator'])
        chiller_dict['condenser'] = dict(chiller_dict['condenser'])
        chiller_dict['compressor'] = dict(chiller_dict['compressor'])
        
        await db.chillers.insert_one(chiller_dict)
        created_chillers.append(chiller.model_dump())
    
    return {"message": f"Successfully uploaded {len(created_chillers)} chillers", "chillers": created_chillers}

@api_router.post("/upload/pumps")
async def upload_pump_excel(
    file: UploadFile = File(...),
    project_id: str = Form(...),
    current_user: dict = Depends(get_current_active_user)
):
    """Upload pump data from Excel"""
    pumps_data = await excel_handler.parse_pump_excel(file)
    
    created_pumps = []
    for pump_data in pumps_data:
        pump_create = PumpCreate(**pump_data, project_id=project_id)
        pump = Pump(user_id=current_user['sub'], **pump_create.model_dump())
        
        pump_dict = pump.model_dump()
        pump_dict['created_at'] = pump_dict['created_at'].isoformat()
        pump_dict['updated_at'] = pump_dict['updated_at'].isoformat()
        
        await db.pumps.insert_one(pump_dict)
        created_pumps.append(pump.model_dump())
    
    return {"message": f"Successfully uploaded {len(created_pumps)} pumps", "pumps": created_pumps}

@api_router.post("/upload/cooling-towers")
async def upload_cooling_tower_excel(
    file: UploadFile = File(...),
    project_id: str = Form(...),
    current_user: dict = Depends(get_current_active_user)
):
    """Upload cooling tower data from Excel"""
    towers_data = await excel_handler.parse_cooling_tower_excel(file)
    
    created_towers = []
    for tower_data in towers_data:
        tower_create = CoolingTowerCreate(**tower_data, project_id=project_id)
        
        heat_rejection = CoolingTowerCalculations.calculate_heat_rejection(
            tower_data['water_flow'], tower_data['inlet_temp'], tower_data['outlet_temp']
        )
        efficiency = CoolingTowerCalculations.calculate_efficiency(heat_rejection, tower_data['fan_power'])
        
        tower = CoolingTower(
            user_id=current_user['sub'],
            **tower_create.model_dump(),
            heat_rejection=heat_rejection,
            efficiency=efficiency
        )
        
        tower_dict = tower.model_dump()
        tower_dict['created_at'] = tower_dict['created_at'].isoformat()
        tower_dict['updated_at'] = tower_dict['updated_at'].isoformat()
        
        await db.cooling_towers.insert_one(tower_dict)
        created_towers.append(tower.model_dump())
    
    return {"message": f"Successfully uploaded {len(created_towers)} cooling towers", "towers": created_towers}

# ==================== AI INSIGHTS ENDPOINTS ====================

@api_router.post("/ai/analyze", response_model=AIInsightResponse)
async def analyze_plant(request: AIInsightRequest, current_user: dict = Depends(get_current_active_user)):
    """Get AI-powered insights for plant performance"""
    # Get equipment data
    chillers = await db.chillers.find({"project_id": request.project_id, "user_id": current_user['sub']}, {"_id": 0}).to_list(100)
    pumps = await db.pumps.find({"project_id": request.project_id, "user_id": current_user['sub']}, {"_id": 0}).to_list(100)
    towers = await db.cooling_towers.find({"project_id": request.project_id, "user_id": current_user['sub']}, {"_id": 0}).to_list(100)
    
    if request.analysis_type == "chiller" or request.analysis_type == "general":
        result = await ai_service.analyze_chiller_performance(chillers)
    elif request.analysis_type == "pump":
        result = await ai_service.analyze_pump_performance(pumps)
    elif request.analysis_type == "cooling_tower":
        result = await ai_service.analyze_cooling_tower_performance(towers)
    else:
        # General analysis
        result = await ai_service.analyze_chiller_performance(chillers)
    
    return AIInsightResponse(**result)

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
