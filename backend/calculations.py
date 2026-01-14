from typing import Dict, Any, Optional

class ChillerCalculations:
    @staticmethod
    def calculate_cooling_capacity(evaporator_flow: float, temp_diff: float) -> float:
        """
        Calculate cooling capacity in TR (Tons of Refrigeration)
        Formula: TR = (Flow rate m³/hr × ΔT × ρ × Cp) / 3.517
        Assuming water density ρ = 1000 kg/m³ and Cp = 4.186 kJ/kg·K
        """
        # TR = (m³/hr × 1000 kg/m³ × 4.186 kJ/kg·K × ΔT) / 3.517 kW/TR
        capacity_kw = evaporator_flow * 1000 * 4.186 * temp_diff / 3600  # Convert to kW
        capacity_tr = capacity_kw / 3.517  # Convert kW to TR
        return round(capacity_tr, 2)
    
    @staticmethod
    def calculate_cop(cooling_capacity_tr: float, input_power_kw: float) -> float:
        """
        Calculate Coefficient of Performance (COP)
        COP = Cooling Capacity (kW) / Input Power (kW)
        """
        if input_power_kw == 0:
            return 0
        cooling_capacity_kw = cooling_capacity_tr * 3.517
        cop = cooling_capacity_kw / input_power_kw
        return round(cop, 2)
    
    @staticmethod
    def calculate_kw_per_tr(input_power_kw: float, cooling_capacity_tr: float) -> float:
        """
        Calculate kW/TR efficiency metric
        """
        if cooling_capacity_tr == 0:
            return 0
        kw_per_tr = input_power_kw / cooling_capacity_tr
        return round(kw_per_tr, 3)
    
    @staticmethod
    def calculate_approach(saturation_temp: float, leaving_water_temp: float) -> float:
        """
        Calculate approach temperature
        Approach = Leaving Water Temp - Saturation Temp
        """
        return round(abs(leaving_water_temp - saturation_temp), 2)
    
    @staticmethod
    def calculate_chiller_metrics(chiller_data: Dict[str, Any]) -> Dict[str, float]:
        """
        Calculate all chiller performance metrics
        """
        evaporator = chiller_data.get('evaporator', {})
        compressor = chiller_data.get('compressor', {})
        
        cooling_capacity = ChillerCalculations.calculate_cooling_capacity(
            evaporator.get('water_flow', 0),
            evaporator.get('temp_difference', 0)
        )
        
        cop = ChillerCalculations.calculate_cop(
            cooling_capacity,
            compressor.get('input_power', 0)
        )
        
        kw_per_tr = ChillerCalculations.calculate_kw_per_tr(
            compressor.get('input_power', 0),
            cooling_capacity
        )
        
        return {
            'cooling_capacity': cooling_capacity,
            'cop': cop,
            'kw_per_tr': kw_per_tr
        }

class CoolingTowerCalculations:
    @staticmethod
    def calculate_heat_rejection(water_flow: float, inlet_temp: float, outlet_temp: float) -> float:
        """
        Calculate heat rejection in kW
        Q = Flow × ρ × Cp × ΔT
        """
        temp_diff = abs(inlet_temp - outlet_temp)
        heat_rejection_kw = (water_flow * 1000 * 4.186 * temp_diff) / 3600
        return round(heat_rejection_kw, 2)
    
    @staticmethod
    def calculate_efficiency(heat_rejection: float, fan_power: float) -> float:
        """
        Calculate cooling tower efficiency
        Efficiency = (Heat Rejection / Fan Power) × 100
        """
        if fan_power == 0:
            return 0
        efficiency = (heat_rejection / fan_power) * 100
        return round(efficiency, 2)

class PlantCalculations:
    @staticmethod
    def calculate_plant_kw_per_tr(
        total_chiller_power: float,
        total_pump_power: float,
        total_ct_power: float,
        total_cooling_capacity: float
    ) -> float:
        """
        Calculate overall plant kW/TR
        """
        if total_cooling_capacity == 0:
            return 0
        total_power = total_chiller_power + total_pump_power + total_ct_power
        plant_kw_per_tr = total_power / total_cooling_capacity
        return round(plant_kw_per_tr, 3)
    
    @staticmethod
    def calculate_co2_reduction(energy_saved_kwh: float, co2_factor: float = 0.5) -> float:
        """
        Calculate CO2 reduction in tonnes
        CO2 (tCO2) = Energy Saved (kWh) × CO2 Factor (kg/kWh) / 1000
        """
        co2_reduction_tonnes = (energy_saved_kwh * co2_factor) / 1000
        return round(co2_reduction_tonnes, 2)
    
    @staticmethod
    def calculate_equivalent_trees(co2_tonnes: float) -> int:
        """
        Calculate equivalent trees planted
        Assuming 1 tree absorbs ~22 kg CO2 per year
        """
        trees = int((co2_tonnes * 1000) / 22)
        return trees
    
    @staticmethod
    def calculate_deviation_percentage(actual: float, rated: float) -> float:
        """
        Calculate percentage deviation from rated
        """
        if rated == 0:
            return 0
        deviation = ((actual - rated) / rated) * 100
        return round(deviation, 2)
