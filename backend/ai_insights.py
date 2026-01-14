from emergentintegrations.llm.chat import LlmChat, UserMessage
import os
from typing import List, Dict, Any
import json
from dotenv import load_dotenv

load_dotenv()

class AIInsightsService:
    def __init__(self):
        self.api_key = os.environ.get('EMERGENT_LLM_KEY')
        
    async def analyze_chiller_performance(self, chillers_data: List[Dict[str, Any]], rated_data: List[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Analyze chiller performance and provide AI-powered insights
        """
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"chiller-analysis-{id(chillers_data)}",
            system_message="You are an expert in HVAC and chiller plant optimization. Analyze the data and provide actionable insights."
        ).with_model("openai", "gpt-5.2")
        
        analysis_prompt = f"""
Analyze the following chiller plant data and provide insights:

Chillers Data:
{json.dumps(chillers_data, indent=2)}

{'Rated Data:' + json.dumps(rated_data, indent=2) if rated_data else 'No rated data available.'}

Provide:
1. Key inefficiencies or issues (list 3-5 specific problems)
2. Actionable recommendations (list 3-5 specific actions)
3. Equipment that needs attention (list equipment IDs/names with severity: high/medium/low)

Format your response as JSON with keys: "insights", "recommendations", "flagged_equipment"
Each flagged equipment should have: {{"name": "...", "issue": "...", "severity": "..."}}
"""
        
        user_message = UserMessage(text=analysis_prompt)
        response = await chat.send_message(user_message)
        
        try:
            # Try to parse JSON response
            result = json.loads(response)
        except:
            # Fallback if response is not JSON
            result = {
                "insights": [response[:500]],
                "recommendations": ["Review the analysis and consult with HVAC expert"],
                "flagged_equipment": []
            }
        
        return result
    
    async def analyze_pump_performance(self, pumps_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyze pump performance
        """
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"pump-analysis-{id(pumps_data)}",
            system_message="You are an expert in pump systems and energy efficiency. Analyze pump data and provide insights."
        ).with_model("openai", "gpt-5.2")
        
        analysis_prompt = f"""
Analyze pump system performance:

Pumps Data:
{json.dumps(pumps_data, indent=2)}

Identify:
1. Underperforming pumps (low efficiency)
2. Optimization opportunities
3. Maintenance recommendations

Format as JSON: {{"insights": [...], "recommendations": [...], "flagged_equipment": [...]}}
"""
        
        user_message = UserMessage(text=analysis_prompt)
        response = await chat.send_message(user_message)
        
        try:
            result = json.loads(response)
        except:
            result = {
                "insights": [response[:500]],
                "recommendations": [],
                "flagged_equipment": []
            }
        
        return result
    
    async def analyze_cooling_tower_performance(self, cooling_towers_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyze cooling tower performance
        """
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"ct-analysis-{id(cooling_towers_data)}",
            system_message="You are an expert in cooling tower systems. Analyze performance and provide recommendations."
        ).with_model("openai", "gpt-5.2")
        
        analysis_prompt = f"""
Analyze cooling tower performance:

Cooling Towers Data:
{json.dumps(cooling_towers_data, indent=2)}

Provide:
1. Performance issues
2. Efficiency recommendations
3. Maintenance needs

Format as JSON: {{"insights": [...], "recommendations": [...], "flagged_equipment": [...]}}
"""
        
        user_message = UserMessage(text=analysis_prompt)
        response = await chat.send_message(user_message)
        
        try:
            result = json.loads(response)
        except:
            result = {
                "insights": [response[:500]],
                "recommendations": [],
                "flagged_equipment": []
            }
        
        return result
    
    async def generate_plant_summary(self, all_data: Dict[str, Any]) -> str:
        """
        Generate overall plant performance summary
        """
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"plant-summary-{id(all_data)}",
            system_message="You are an expert energy manager. Provide concise, actionable plant performance summaries."
        ).with_model("openai", "gpt-5.2")
        
        summary_prompt = f"""
Generate a brief executive summary (3-4 sentences) of the chiller plant performance:

Plant Data:
{json.dumps(all_data, indent=2)}

Focus on overall efficiency, critical issues, and top priority actions.
"""
        
        user_message = UserMessage(text=summary_prompt)
        response = await chat.send_message(user_message)
        
        return response
