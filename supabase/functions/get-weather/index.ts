import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CityWeather {
  name: string;
  lat: number;
  lon: number;
  country: string;
}

const cities: CityWeather[] = [
  { name: "Paris", lat: 48.8566, lon: 2.3522, country: "France" },
  { name: "Tokyo", lat: 35.6762, lon: 139.6503, country: "Japan" },
  { name: "New York", lat: 40.7128, lon: -74.0060, country: "USA" },
  { name: "Dubai", lat: 25.2048, lon: 55.2708, country: "UAE" },
  { name: "London", lat: 51.5074, lon: -0.1278, country: "UK" },
  { name: "Sydney", lat: -33.8688, lon: 151.2093, country: "Australia" },
];

const mapCondition = (weatherId: number): string => {
  if (weatherId >= 200 && weatherId < 300) return "rainy"; // Thunderstorm
  if (weatherId >= 300 && weatherId < 400) return "rainy"; // Drizzle
  if (weatherId >= 500 && weatherId < 600) return "rainy"; // Rain
  if (weatherId >= 600 && weatherId < 700) return "snowy"; // Snow
  if (weatherId >= 700 && weatherId < 800) return "windy"; // Atmosphere (fog, mist, etc.)
  if (weatherId === 800) return "sunny"; // Clear
  if (weatherId === 801) return "partly-cloudy"; // Few clouds
  if (weatherId > 801) return "cloudy"; // Clouds
  return "sunny";
};

const getGradient = (condition: string, temp: number): string => {
  if (temp >= 30) return "from-amber-400 via-orange-500 to-red-500";
  if (condition === "sunny") return "from-orange-400 via-amber-500 to-yellow-500";
  if (condition === "partly-cloudy") return "from-blue-400 via-blue-500 to-indigo-600";
  if (condition === "cloudy") return "from-slate-400 via-slate-500 to-slate-600";
  if (condition === "rainy") return "from-cyan-500 via-blue-600 to-indigo-700";
  if (condition === "snowy") return "from-blue-200 via-cyan-300 to-blue-400";
  if (condition === "windy") return "from-teal-400 via-cyan-500 to-blue-500";
  return "from-sky-400 via-cyan-500 to-teal-500";
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('OPENWEATHERMAP_API_KEY');
    
    if (!apiKey) {
      console.error("OPENWEATHERMAP_API_KEY not found");
      return new Response(
        JSON.stringify({ error: "Weather API key not configured" }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log("Fetching weather data for", cities.length, "cities");

    const weatherPromises = cities.map(async (city) => {
      try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${city.lat}&lon=${city.lon}&appid=${apiKey}&units=metric`;
        console.log(`Fetching weather for ${city.name}`);
        
        const response = await fetch(url);
        
        if (!response.ok) {
          console.error(`Failed to fetch weather for ${city.name}:`, response.status);
          return null;
        }
        
        const data = await response.json();
        console.log(`Weather data for ${city.name}:`, data.main?.temp, data.weather?.[0]?.id);
        
        const condition = mapCondition(data.weather[0].id);
        const temp = Math.round(data.main.temp);
        
        return {
          region: city.name,
          country: city.country,
          temp,
          condition,
          humidity: data.main.humidity,
          wind: Math.round(data.wind.speed * 3.6), // Convert m/s to km/h
          gradient: getGradient(condition, temp),
          description: data.weather[0].description,
        };
      } catch (error) {
        console.error(`Error fetching weather for ${city.name}:`, error);
        return null;
      }
    });

    const results = await Promise.all(weatherPromises);
    const weatherData = results.filter((result) => result !== null);

    console.log("Successfully fetched weather for", weatherData.length, "cities");

    return new Response(
      JSON.stringify({ weatherData }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in get-weather function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
