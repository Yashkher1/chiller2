from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import uuid

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    hashed_password: str
    role: str = "viewer"  # admin or viewer
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class UserCreate(BaseModel):
    email: str
    password: str
    role: str = "viewer"

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    email: str
    role: str
    created_at: datetime
    is_active: bool

class LoginRequest(BaseModel):
    email: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class EvaporatorData(BaseModel):
    entering_temp: float
    leaving_temp: float
    temp_difference: float
    saturation_temp: float
    approach: float
    water_flow: float  # m³/hr

class CondenserData(BaseModel):
    entering_temp: float
    leaving_temp: float
    temp_difference: float
    saturation_temp: float
    approach: float
    water_flow: float  # m³/hr

class CompressorData(BaseModel):
    load_percent: float
    input_power: float  # kW

class Chiller(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    project_id: str
    name: str
    evaporator: EvaporatorData
    condenser: CondenserData
    compressor: CompressorData
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Calculated fields
    cooling_capacity: Optional[float] = None  # TR
    cop: Optional[float] = None
    kw_per_tr: Optional[float] = None

class ChillerCreate(BaseModel):
    name: str
    evaporator: EvaporatorData
    condenser: CondenserData
    compressor: CompressorData
    project_id: str

class Pump(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    project_id: str
    name: str
    water_flow: float  # m³/hr
    pump_power: float  # kW
    pump_efficiency: float  # %
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PumpCreate(BaseModel):
    name: str
    water_flow: float
    pump_power: float
    pump_efficiency: float
    project_id: str

class CoolingTower(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    project_id: str
    name: str
    water_flow: float  # m³/hr
    inlet_temp: float
    outlet_temp: float
    approach: float
    fan_power: float  # kW
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Calculated fields
    heat_rejection: Optional[float] = None  # kW
    efficiency: Optional[float] = None

class CoolingTowerCreate(BaseModel):
    name: str
    water_flow: float
    inlet_temp: float
    outlet_temp: float
    approach: float
    fan_power: float
    project_id: str

class RatedData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    equipment_type: str  # chiller, pump, cooling_tower
    equipment_id: str
    rated_cop: Optional[float] = None
    rated_kw_per_tr: Optional[float] = None
    rated_flow_rate: Optional[float] = None
    design_temp_entering: Optional[float] = None
    design_temp_leaving: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RatedDataCreate(BaseModel):
    equipment_type: str
    equipment_id: str
    rated_cop: Optional[float] = None
    rated_kw_per_tr: Optional[float] = None
    rated_flow_rate: Optional[float] = None
    design_temp_entering: Optional[float] = None
    design_temp_leaving: Optional[float] = None

class WeatherBinData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    project_id: str
    temperature_range: str
    hours_per_year: float
    expected_performance: Dict[str, Any]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WeatherBinDataCreate(BaseModel):
    temperature_range: str
    hours_per_year: float
    expected_performance: Dict[str, Any]
    project_id: str

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    description: Optional[str] = None
    baseline_energy: Optional[float] = None  # kWh
    baseline_cost: Optional[float] = None
    co2_factor: float = 0.5  # kg CO2 per kWh (default)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    baseline_energy: Optional[float] = None
    baseline_cost: Optional[float] = None
    co2_factor: float = 0.5

class DashboardKPIs(BaseModel):
    project_id: str
    total_chillers: int
    total_pumps: int
    total_cooling_towers: int
    average_kw_per_tr: Optional[float] = None
    total_energy_consumption: Optional[float] = None  # kWh
    plant_efficiency: Optional[float] = None  # %
    cost_savings: Optional[float] = None
    co2_reduction: Optional[float] = None  # tCO2/year
    equivalent_trees: Optional[int] = None

class AIInsightRequest(BaseModel):
    project_id: str
    analysis_type: str = "general"  # general, efficiency, deviation

class AIInsightResponse(BaseModel):
    insights: List[str]
    recommendations: List[str]
    flagged_equipment: List[Dict[str, Any]]
