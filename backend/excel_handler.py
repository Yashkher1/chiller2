import openpyxl
from typing import Dict, Any, List, Optional
from fastapi import UploadFile, HTTPException
import io

class ExcelUploadHandler:
    @staticmethod
    async def parse_chiller_excel(file: UploadFile) -> List[Dict[str, Any]]:
        """
        Parse chiller data from Excel file
        Expected columns: Name, Evap_Entering_Temp, Evap_Leaving_Temp, Evap_Temp_Diff,
                         Evap_Saturation_Temp, Evap_Approach, Evap_Water_Flow,
                         Cond_Entering_Temp, Cond_Leaving_Temp, Cond_Temp_Diff,
                         Cond_Saturation_Temp, Cond_Approach, Cond_Water_Flow,
                         Compressor_Load, Input_Power
        """
        try:
            contents = await file.read()
            workbook = openpyxl.load_workbook(io.BytesIO(contents))
            sheet = workbook.active
            
            # Get headers from first row
            headers = [cell.value for cell in sheet[1]]
            
            chillers = []
            for row in sheet.iter_rows(min_row=2, values_only=True):
                if not any(row):  # Skip empty rows
                    continue
                
                data = dict(zip(headers, row))
                
                # Validate required fields
                required_fields = ['Name', 'Evap_Water_Flow', 'Input_Power']
                if not all(field in data and data[field] is not None for field in required_fields):
                    continue
                
                chiller = {
                    'name': str(data.get('Name', '')),
                    'evaporator': {
                        'entering_temp': float(data.get('Evap_Entering_Temp', 0)),
                        'leaving_temp': float(data.get('Evap_Leaving_Temp', 0)),
                        'temp_difference': float(data.get('Evap_Temp_Diff', 0)),
                        'saturation_temp': float(data.get('Evap_Saturation_Temp', 0)),
                        'approach': float(data.get('Evap_Approach', 0)),
                        'water_flow': float(data.get('Evap_Water_Flow', 0))
                    },
                    'condenser': {
                        'entering_temp': float(data.get('Cond_Entering_Temp', 0)),
                        'leaving_temp': float(data.get('Cond_Leaving_Temp', 0)),
                        'temp_difference': float(data.get('Cond_Temp_Diff', 0)),
                        'saturation_temp': float(data.get('Cond_Saturation_Temp', 0)),
                        'approach': float(data.get('Cond_Approach', 0)),
                        'water_flow': float(data.get('Cond_Water_Flow', 0))
                    },
                    'compressor': {
                        'load_percent': float(data.get('Compressor_Load', 0)),
                        'input_power': float(data.get('Input_Power', 0))
                    }
                }
                chillers.append(chiller)
            
            return chillers
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error parsing Excel file: {str(e)}")
    
    @staticmethod
    async def parse_pump_excel(file: UploadFile) -> List[Dict[str, Any]]:
        """
        Parse pump data from Excel
        Expected columns: Name, Water_Flow, Pump_Power, Pump_Efficiency
        """
        try:
            contents = await file.read()
            workbook = openpyxl.load_workbook(io.BytesIO(contents))
            sheet = workbook.active
            
            headers = [cell.value for cell in sheet[1]]
            
            pumps = []
            for row in sheet.iter_rows(min_row=2, values_only=True):
                if not any(row):
                    continue
                
                data = dict(zip(headers, row))
                
                pump = {
                    'name': str(data.get('Name', '')),
                    'water_flow': float(data.get('Water_Flow', 0)),
                    'pump_power': float(data.get('Pump_Power', 0)),
                    'pump_efficiency': float(data.get('Pump_Efficiency', 0))
                }
                pumps.append(pump)
            
            return pumps
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error parsing Excel file: {str(e)}")
    
    @staticmethod
    async def parse_cooling_tower_excel(file: UploadFile) -> List[Dict[str, Any]]:
        """
        Parse cooling tower data from Excel
        Expected columns: Name, Water_Flow, Inlet_Temp, Outlet_Temp, Approach, Fan_Power
        """
        try:
            contents = await file.read()
            workbook = openpyxl.load_workbook(io.BytesIO(contents))
            sheet = workbook.active
            
            headers = [cell.value for cell in sheet[1]]
            
            towers = []
            for row in sheet.iter_rows(min_row=2, values_only=True):
                if not any(row):
                    continue
                
                data = dict(zip(headers, row))
                
                tower = {
                    'name': str(data.get('Name', '')),
                    'water_flow': float(data.get('Water_Flow', 0)),
                    'inlet_temp': float(data.get('Inlet_Temp', 0)),
                    'outlet_temp': float(data.get('Outlet_Temp', 0)),
                    'approach': float(data.get('Approach', 0)),
                    'fan_power': float(data.get('Fan_Power', 0))
                }
                towers.append(tower)
            
            return towers
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error parsing Excel file: {str(e)}")
    
    @staticmethod
    def validate_units(data: Dict[str, Any], expected_unit: str = "m³/hr") -> List[str]:
        """
        Validate that water flow rates are in correct units
        Returns list of validation warnings
        """
        warnings = []
        
        # Check if water flow values are reasonable (typically 1-1000 m³/hr for chillers)
        if 'water_flow' in data:
            flow = data['water_flow']
            if flow < 0.1 or flow > 10000:
                warnings.append(f"Water flow {flow} {expected_unit} seems unusual. Please verify units.")
        
        return warnings
