import ollama
from typing import List, Optional

class AIService:
    @staticmethod
    def get_ai_response(
        prompt: str, 
        images: Optional[List[str]] = None, 
        model: str = 'codellama', 
        code_context: Optional[str] = None
    ) -> str:
        """
        Sends a request to the local Ollama instance and returns the generated response.
        """
        
        full_prompt = prompt
        if code_context:
            full_prompt = f"Code Context:\n```\n{code_context}\n```\n\nUser Request: {prompt}"
            
        message = {
            'role': 'user',
            'content': full_prompt,
        }
        
        if images:
            message['images'] = images

        try:
            response = ollama.chat(model=model, messages=[message])
            return response['message']['content']
        except Exception as e:
            # In a real app, we'd log this error
            return f"Error communicating with AI: {str(e)}"

# For backward compatibility if needed, but we'll update the routes
def ask_ai(prompt, images=None, model='codellama', code_context=None):
    return AIService.get_ai_response(prompt, images, model, code_context)