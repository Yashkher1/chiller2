import asyncio
import sys
from motor.motor_asyncio import AsyncIOMotorClient
import os
from pathlib import Path
from dotenv import load_dotenv
import uuid
from datetime import datetime, timezone
from passlib.context import CryptContext

# Load environment
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def initialize_data():
    """Initialize database with demo users and project"""
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    print("Initializing database...")
    
    # Create demo admin user
    admin_exists = await db.users.find_one({"email": "admin@cwp.com"}, {"_id": 0})
    if not admin_exists:
        admin_user = {
            "id": str(uuid.uuid4()),
            "email": "admin@cwp.com",
            "hashed_password": pwd_context.hash("admin123"),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "is_active": True
        }
        await db.users.insert_one(admin_user)
        print("✓ Created admin user: admin@cwp.com / admin123")
    
    # Create demo viewer user
    viewer_exists = await db.users.find_one({"email": "viewer@cwp.com"}, {"_id": 0})
    if not viewer_exists:
        viewer_user = {
            "id": str(uuid.uuid4()),
            "email": "viewer@cwp.com",
            "hashed_password": pwd_context.hash("viewer123"),
            "role": "viewer",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "is_active": True
        }
        await db.users.insert_one(viewer_user)
        print("✓ Created viewer user: viewer@cwp.com / viewer123")
    
    # Create demo project
    admin_user = await db.users.find_one({"email": "admin@cwp.com"}, {"_id": 0})
    if admin_user:
        project_exists = await db.projects.find_one({"user_id": admin_user["id"]}, {"_id": 0})
        if not project_exists:
            demo_project = {
                "id": str(uuid.uuid4()),
                "user_id": admin_user["id"],
                "name": "Demo Plant",
                "description": "Demo chilled water plant for testing",
                "baseline_energy": 5000000,  # 5 GWh baseline
                "baseline_cost": 500000,  # $500k baseline
                "co2_factor": 0.5,
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
            await db.projects.insert_one(demo_project)
            print("✓ Created demo project: Demo Plant")
    
    print("\nInitialization complete!")
    print("\nLogin credentials:")
    print("  Admin: admin@cwp.com / admin123")
    print("  Viewer: viewer@cwp.com / viewer123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(initialize_data())
