import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// City coordinates for Indian destinations
const cityCoordinates = {
  "Mumbai": { lat: 19.0760, lng: 72.8777 },
  "Delhi": { lat: 28.6139, lng: 77.2090 },
  "Bangalore": { lat: 12.9716, lng: 77.5946 },
  "Chennai": { lat: 13.0827, lng: 80.2707 },
  "Kolkata": { lat: 22.5726, lng: 88.3639 },
  "Pune": { lat: 18.5204, lng: 73.8567 },
  "Hyderabad": { lat: 17.3850, lng: 78.4867 },
  "Ahmedabad": { lat: 23.0225, lng: 72.5714 },
  "Jaipur": { lat: 26.9124, lng: 75.7873 },
  "Goa": { lat: 15.2993, lng: 74.1240 },
  "Kochi": { lat: 9.9312, lng: 76.2673 },
  "Agra": { lat: 27.1767, lng: 78.0081 },
  "Taj Mahal": { lat: 27.1751, lng: 78.0421 },
  "Kerala Backwaters": { lat: 9.4981, lng: 76.3388 },
  "Alleppey": { lat: 9.4981, lng: 76.3388 }
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { origin, destination, mode = "driving" } = await req.json();

    if (!origin || !destination) {
      throw new Error('Origin and destination are required');
    }

    // Get coordinates for origin and destination
    const originCoords = cityCoordinates[origin] || { lat: 19.0760, lng: 72.8777 };
    const destCoords = cityCoordinates[destination] || { lat: 28.6139, lng: 77.2090 };

    // Calculate distance and duration (simplified calculation)
    const distance = calculateDistance(originCoords, destCoords);
    const duration = calculateDuration(distance, mode);

    // Generate route waypoints (simplified)
    const waypoints = generateWaypoints(originCoords, destCoords);

    const directions = {
      origin: {
        name: origin,
        coordinates: originCoords
      },
      destination: {
        name: destination,
        coordinates: destCoords
      },
      mode,
      distance: `${distance.toFixed(1)} km`,
      duration,
      waypoints,
      instructions: generateInstructions(origin, destination, distance, mode),
      mapUrl: `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${originCoords.lat},${originCoords.lng};${destCoords.lat},${destCoords.lng}`,
      embedUrl: `https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(originCoords.lng, destCoords.lng)-0.1},${Math.min(originCoords.lat, destCoords.lat)-0.1},${Math.max(originCoords.lng, destCoords.lng)+0.1},${Math.max(originCoords.lat, destCoords.lat)+0.1}&layer=mapnik&marker=${originCoords.lat},${originCoords.lng}&marker=${destCoords.lat},${destCoords.lng}`
    };

    return new Response(JSON.stringify(directions), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in directions function:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to get directions' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// Helper function to calculate distance between two points
function calculateDistance(origin: {lat: number, lng: number}, destination: {lat: number, lng: number}): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (destination.lat - origin.lat) * Math.PI / 180;
  const dLng = (destination.lng - origin.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(origin.lat * Math.PI / 180) * Math.cos(destination.lat * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Helper function to calculate duration based on distance and mode
function calculateDuration(distance: number, mode: string): string {
  let speed = 60; // Default speed in km/h
  
  switch (mode) {
    case 'walking':
      speed = 5;
      break;
    case 'cycling':
      speed = 15;
      break;
    case 'driving':
      speed = 60;
      break;
    case 'transit':
      speed = 40;
      break;
  }
  
  const hours = distance / speed;
  const minutes = Math.round(hours * 60);
  
  if (minutes < 60) {
    return `${minutes}m`;
  } else {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
}

// Helper function to generate waypoints
function generateWaypoints(origin: {lat: number, lng: number}, destination: {lat: number, lng: number}): Array<{lat: number, lng: number, name: string}> {
  const waypoints = [];
  const steps = 3; // Number of intermediate points
  
  for (let i = 1; i < steps; i++) {
    const ratio = i / steps;
    const lat = origin.lat + (destination.lat - origin.lat) * ratio;
    const lng = origin.lng + (destination.lng - origin.lng) * ratio;
    waypoints.push({
      lat: parseFloat(lat.toFixed(4)),
      lng: parseFloat(lng.toFixed(4)),
      name: `Waypoint ${i}`
    });
  }
  
  return waypoints;
}

// Helper function to generate driving instructions
function generateInstructions(origin: string, destination: string, distance: number, mode: string): string[] {
  const instructions = [
    `Start from ${origin}`,
    `Head towards ${destination}`,
    `Continue for approximately ${distance.toFixed(1)} km`
  ];
  
  if (mode === 'driving') {
    instructions.push('Follow traffic signs and road conditions');
    instructions.push('Consider fuel stops for long journeys');
  } else if (mode === 'walking') {
    instructions.push('Stay on pedestrian paths and sidewalks');
    instructions.push('Take breaks as needed');
  } else if (mode === 'cycling') {
    instructions.push('Use bicycle lanes where available');
    instructions.push('Wear safety gear and follow traffic rules');
  }
  
  instructions.push(`Arrive at ${destination}`);
  
  return instructions;
}
