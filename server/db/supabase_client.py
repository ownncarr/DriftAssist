from supabase import create_client, Client
from server.config import get_settings

settings = get_settings()
supabase: Client = create_client(settings.supabase_url, settings.supabase_key)

def get_supabase():
    return supabase
