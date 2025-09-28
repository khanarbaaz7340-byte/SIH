import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  MapPin, 
  Star, 
  Clock, 
  Camera, 
  Navigation,
  Search,
  Heart,
  Share,
  Route,
  Car,
  User,
  Bike
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Tourist Place Images
import tajMahalImage from "@/assets/taj-mahal.jpg";
import goaBeachImage from "@/assets/goa-beach.jpg";
import keralaBackwatersImage from "@/assets/kerala-backwaters.jpg";
import jaipurPalaceImage from "@/assets/jaipur-palace.jpg";
import manaliValleyImage from "@/assets/manali-valley.jpg";
import mysorePalaceImage from "@/assets/mysore-palace.jpg";
import goldenTempleImage from "@/assets/golden-temple.jpg";
import rishikeshImage from "@/assets/rishikesh.jpg";
import pondicherryImage from "@/assets/pondicherry.jpg";

const TouristPlaces = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [directionsData, setDirectionsData] = useState<any>(null);
  const [loadingDirections, setLoadingDirections] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number, name: string} | null>(null);
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [weatherData, setWeatherData] = useState<any>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const { toast } = useToast();

  // Get user's current location
  const getUserLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location Not Supported",
        description: "Geolocation is not supported by this browser.",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({
          lat: latitude,
          lng: longitude,
          name: "Your Location"
        });
        setLocationPermission('granted');
        toast({
          title: "Location Found",
          description: "Your current location has been detected!",
        });
      },
      (error) => {
        console.error('Error getting location:', error);
        setLocationPermission('denied');
        toast({
          title: "Location Access Denied",
          description: "Please allow location access for accurate directions.",
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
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
    "Goa Beaches": { lat: 15.2993, lng: 74.1240 },
    "Kochi": { lat: 9.9312, lng: 76.2673 },
    "Agra": { lat: 27.1767, lng: 78.0081 },
    "Taj Mahal": { lat: 27.1751, lng: 78.0421 },
    "Kerala Backwaters": { lat: 9.4981, lng: 76.3388 },
    "Alleppey": { lat: 9.4981, lng: 76.3388 },
    "NIT Warangal": { lat: 17.9849, lng: 79.5350 },
    "Warangal": { lat: 17.9689, lng: 79.5941 },
    "Golden Temple": { lat: 31.6200, lng: 74.8765 },
    "Amritsar": { lat: 31.6200, lng: 74.8765 },
    "Rishikesh": { lat: 30.0869, lng: 78.2676 },
    "Pondicherry": { lat: 11.9139, lng: 79.8145 },
    "Leh Ladakh": { lat: 34.1526, lng: 77.5771 },
    "Leh": { lat: 34.1526, lng: 77.5771 },
    "Shimla": { lat: 31.1048, lng: 77.1734 },
    "Varanasi": { lat: 25.3176, lng: 82.9739 }
  };

  const calculateDistance = (origin: {lat: number, lng: number}, destination: {lat: number, lng: number}): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (destination.lat - origin.lat) * Math.PI / 180;
    const dLng = (destination.lng - origin.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(origin.lat * Math.PI / 180) * Math.cos(destination.lat * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const calculateDuration = (distance: number, mode: string): string => {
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
  };

  const generateInstructions = (origin: string, destination: string, distance: number, mode: string): string[] => {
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
  };

  // Fetch weather data for a place
  const fetchWeatherForPlace = async (place: any) => {
    setLoadingWeather(true);
    try {
      const response = await fetch(`https://wttr.in/${place.name}?format=j1`);
      if (!response.ok) throw new Error('Weather data not available');
      
      const data = await response.json();
      const current = data.current_condition[0];
      
      setWeatherData({
        temperature: parseInt(current.temp_C),
        condition: current.weatherDesc[0].value,
        humidity: parseInt(current.humidity),
        windSpeed: parseInt(current.windspeedKmph),
        feelsLike: parseInt(current.temp_C) + 2,
        icon: getWeatherIcon(current.weatherDesc[0].value)
      });
      
      toast({
        title: "Weather Updated",
        description: `Current weather for ${place.name} has been fetched!`,
      });
    } catch (error) {
      console.error('Error fetching weather:', error);
      toast({
        title: "Weather Failed",
        description: "Unable to fetch weather data. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoadingWeather(false);
    }
  };

  const getWeatherIcon = (condition: string) => {
    const conditionLower = condition.toLowerCase();
    if (conditionLower.includes('clear') || conditionLower.includes('sunny')) return '☀️';
    if (conditionLower.includes('cloud')) return '☁️';
    if (conditionLower.includes('rain')) return '🌧️';
    if (conditionLower.includes('storm')) return '⛈️';
    if (conditionLower.includes('snow')) return '❄️';
    if (conditionLower.includes('fog') || conditionLower.includes('mist')) return '🌫️';
    return '🌤️';
  };


  const fetchDirections = async (place: any, mode: string = "driving") => {
    setLoadingDirections(true);
    setSelectedPlace(place);
    
    try {
      // Get coordinates for origin and destination
      let originCoords;
      let originName;
      
      if (userLocation) {
        originCoords = userLocation;
        originName = "Your Location";
      } else {
        // Default to NIT Warangal if no user location
        originCoords = cityCoordinates["NIT Warangal"];
        originName = "NIT Warangal";
      }
      
      const destCoords = cityCoordinates[place.name] || { lat: 28.6139, lng: 77.2090 };

      // Calculate distance and duration
      const distance = calculateDistance(originCoords, destCoords);
      const duration = calculateDuration(distance, mode);

      const directionsData = {
        origin: {
          name: originName,
          coordinates: originCoords
        },
        destination: {
          name: place.name,
          coordinates: destCoords
        },
        mode,
        distance: `${distance.toFixed(1)} km`,
        duration,
        instructions: generateInstructions(originName, place.name, distance, mode),
        mapUrl: `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${originCoords.lat},${originCoords.lng};${destCoords.lat},${destCoords.lng}`,
        embedUrl: `https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(originCoords.lng, destCoords.lng)-0.1},${Math.min(originCoords.lat, destCoords.lat)-0.1},${Math.max(originCoords.lng, destCoords.lng)+0.1},${Math.max(originCoords.lat, destCoords.lat)+0.1}&layer=mapnik&marker=${originCoords.lat},${originCoords.lng}&marker=${destCoords.lat},${destCoords.lng}`
      };

      setDirectionsData(directionsData);
      toast({
        title: "Directions Found",
        description: `Route to ${place.name} has been calculated!`,
      });
    } catch (error) {
      console.error('Error calculating directions:', error);
      toast({
        title: "Directions Failed",
        description: "Unable to calculate directions. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoadingDirections(false);
    }
  };

  const placesData = [
    {
      id: 1,
      name: "Taj Mahal",
      location: "Agra, Uttar Pradesh",
      rating: 4.9,
      category: "Heritage",
      timings: "6:00 AM - 7:00 PM",
      entryFee: "₹250 (Indians), ₹1300 (Foreigners)",
      image: tajMahalImage,
      description: "One of the Seven Wonders of the World, this ivory-white marble mausoleum was built by Emperor Shah Jahan in memory of his beloved wife Mumtaz Mahal. A UNESCO World Heritage Site and symbol of eternal love.",
      highlights: ["Mughal Architecture", "UNESCO World Heritage", "Photography Spot", "Historical Monument", "Marble Craftsmanship"],
      bestTime: {
        peak: "October to March",
        shoulder: "April to June", 
        monsoon: "July to September",
        off: "Avoid summer months (May-July)"
      },
      nearbyAttractions: ["Agra Fort", "Mehtab Bagh", "Itmad-ud-Daulah"],
      duration: "2-3 hours",
      accessibility: "Wheelchair accessible",
      languages: ["Hindi", "English", "Urdu"],
      specialNotes: "Closed on Fridays for prayers. Full moon nights offer special viewing."
    },
    {
      id: 2,
      name: "Goa Beaches",
      location: "Goa",
      rating: 4.7,
      category: "Beach",
      timings: "24 Hours",
      entryFee: "Free (Beach access)",
      image: goaBeachImage,
      description: "Goa's stunning coastline features pristine beaches with golden sand, swaying palm trees, vibrant shacks, and exciting water sports. From party beaches like Baga to serene spots like Palolem.",
      highlights: ["Water Sports", "Beach Parties", "Seafood Cuisine", "Sunset Views", "Portuguese Heritage", "Nightlife"],
      bestTime: {
        peak: "November to February",
        shoulder: "March to May",
        monsoon: "June to September",
        off: "Monsoon season (rough seas)"
      },
      nearbyAttractions: ["Basilica of Bom Jesus", "Dudhsagar Falls", "Spice Plantations"],
      duration: "3-7 days",
      accessibility: "Beach wheelchairs available at select locations",
      languages: ["English", "Hindi", "Konkani", "Portuguese"],
      specialNotes: "Monsoon season (June-September) has rough seas. Night swimming not recommended."
    },
    {
      id: 3,
      name: "Kerala Backwaters",
      location: "Alleppey, Kerala",
      rating: 4.8,
      category: "Nature",
      timings: "24 Hours (Houseboat cruises start 12 PM)",
      entryFee: "₹500-₹15,000 (depending on houseboat package)",
      image: keralaBackwatersImage,
      description: "A network of interconnected canals, rivers, lakes and inlets forming a labyrinthine waterway. Experience traditional houseboat cruises through coconut groves, paddy fields, and traditional villages.",
      highlights: ["Houseboat Cruises", "Bird Watching", "Traditional Villages", "Coconut Groves", "Ayurvedic Spas", "Local Cuisine"],
      bestTime: {
        peak: "September to March",
        shoulder: "April to June",
        monsoon: "July to August",
        off: "Avoid heavy monsoon"
      },
      nearbyAttractions: ["Kumarakom Bird Sanctuary", "Vembanad Lake", "Chinese Fishing Nets"],
      duration: "1-3 days",
      accessibility: "Limited wheelchair access on houseboats",
      languages: ["Malayalam", "English", "Hindi", "Tamil"],
      specialNotes: "Advance booking required for houseboats. Mosquito repellent recommended."
    },
    {
      id: 4,
      name: "Jaipur City Palace",
      location: "Jaipur, Rajasthan",
      rating: 4.6,
      category: "Heritage",
      timings: "9:30 AM - 5:00 PM",
      entryFee: "₹700 (Indians), ₹2500 (Foreigners)",
      image: jaipurPalaceImage,
      description: "A magnificent palace complex built by Maharaja Sawai Jai Singh II, showcasing a perfect blend of Rajput and Mughal architecture. Houses museums displaying royal artifacts, textiles, and weapons.",
      highlights: ["Rajput Architecture", "Royal Museums", "Peacock Gate", "Crystal Gallery", "Textile Collection", "Weapon Display"],
      bestTime: {
        peak: "October to March",
        shoulder: "April to June", 
        monsoon: "July to September",
        off: "Avoid summer months (May-July)"
      },
      nearbyAttractions: ["Hawa Mahal", "Jantar Mantar", "Amber Fort"],
      duration: "2-3 hours",
      accessibility: "Partially wheelchair accessible",
      languages: ["Hindi", "English", "Rajasthani"],
      specialNotes: "Audio guides available in multiple languages. Photography charges apply for cameras."
    },
    {
      id: 5,
      name: "Manali Valley",
      location: "Himachal Pradesh",
      rating: 4.5,
      category: "Hill Stations",
      timings: "24 Hours",
      entryFee: "Free (Activity charges vary)",
      image: manaliValleyImage,
      description: "Nestled in the Beas River valley, Manali is a popular hill station offering breathtaking mountain views, adventure activities, and a perfect escape from the plains. Gateway to Lahaul-Spiti and Ladakh.",
      highlights: ["Trekking", "River Rafting", "Paragliding", "Skiing", "Mountain Biking", "Hot Springs"],
      bestTime: {
        peak: "March to June, October to February",
        shoulder: "July to September",
        monsoon: "Avoid heavy rains",
        off: "Winter months (Dec-Feb) for snow"
      },
      nearbyAttractions: ["Rohtang Pass", "Solang Valley", "Hadimba Temple"],
      duration: "3-5 days",
      accessibility: "Limited accessibility in mountain areas",
      languages: ["Hindi", "English", "Himachali"],
      specialNotes: "Inner line permits required for certain areas. Weather can change quickly in mountains."
    },
    {
      id: 6,
      name: "Mysore Palace",
      location: "Mysore, Karnataka",
      rating: 4.7,
      category: "Heritage",
      timings: "10:00 AM - 5:30 PM",
      entryFee: "₹70 (Indians), ₹200 (Foreigners)",
      image: mysorePalaceImage,
      description: "The official residence of the Wadiyar dynasty, this architectural marvel is known for its Indo-Saracenic style. Famous for its grand Dasara celebrations and spectacular evening illumination with 97,000 bulbs.",
      highlights: ["Indo-Saracenic Architecture", "Evening Illumination", "Dasara Festival", "Royal Artifacts", "Durbar Hall", "Golden Throne"],
      bestTime: {
        peak: "October to February",
        shoulder: "March to May",
        monsoon: "June to September",
        off: "Avoid summer heat"
      },
      nearbyAttractions: ["Chamundi Hills", "Brindavan Gardens", "St. Philomena's Church"],
      duration: "1-2 hours",
      accessibility: "Wheelchair accessible with assistance",
      languages: ["Kannada", "English", "Hindi", "Tamil"],
      specialNotes: "Palace illuminated on Sundays and public holidays (7-8 PM). Special entry fees during Dasara."
    },
    {
      id: 7,
      name: "Golden Temple",
      location: "Amritsar, Punjab",
      rating: 4.9,
      category: "Heritage",
      timings: "4:00 AM - 10:00 PM",
      entryFee: "Free",
      image: goldenTempleImage,
      description: "The holiest shrine of Sikhism, known for its stunning golden architecture and the sacred Amrit Sarovar. A place of spiritual peace and community service.",
      highlights: ["Sikh Architecture", "Golden Dome", "Langar (Free Kitchen)", "Spiritual Experience", "Community Service"],
      bestTime: {
        peak: "October to March",
        shoulder: "April to June",
        monsoon: "July to September",
        off: "Avoid extreme summer heat"
      },
      nearbyAttractions: ["Jallianwala Bagh", "Wagah Border", "Partition Museum"],
      duration: "2-3 hours",
      accessibility: "Wheelchair accessible",
      languages: ["Punjabi", "Hindi", "English"],
      specialNotes: "Head covering required. Free langar available 24/7. Photography allowed in designated areas."
    },
    {
      id: 8,
      name: "Rishikesh",
      location: "Uttarakhand",
      rating: 4.6,
      category: "Adventure",
      timings: "24 Hours",
      entryFee: "Free (Activity charges vary)",
      image: rishikeshImage,
      description: "The yoga capital of the world and gateway to the Himalayas. Famous for white water rafting, yoga retreats, and spiritual experiences along the Ganges.",
      highlights: ["White Water Rafting", "Yoga Retreats", "Ganga Aarti", "Trekking", "Bungee Jumping", "Spiritual Tourism"],
      bestTime: {
        peak: "March to June, September to November",
        shoulder: "December to February",
        monsoon: "July to August (risky for water sports)",
        off: "Avoid monsoon for adventure activities"
      },
      nearbyAttractions: ["Haridwar", "Mussoorie", "Dehradun"],
      duration: "3-5 days",
      accessibility: "Limited accessibility in adventure areas",
      languages: ["Hindi", "English", "Sanskrit"],
      specialNotes: "Best for adventure sports and spiritual retreats. River rafting season: September to June."
    },
    {
      id: 9,
      name: "Pondicherry",
      location: "Puducherry",
      rating: 4.5,
      category: "Beach",
      timings: "24 Hours",
      entryFee: "Free (Beach access)",
      image: pondicherryImage,
      description: "A charming French colonial town with beautiful beaches, heritage architecture, and a unique blend of Indian and French cultures. Perfect for a peaceful getaway.",
      highlights: ["French Architecture", "Beach Promenade", "Auroville", "Heritage Walk", "French Cuisine", "Spiritual Centers"],
      bestTime: {
        peak: "October to March",
        shoulder: "April to June",
        monsoon: "July to September",
        off: "Avoid monsoon for beach activities"
      },
      nearbyAttractions: ["Auroville", "Aurobindo Ashram", "Chidambaram"],
      duration: "2-3 days",
      accessibility: "Wheelchair accessible in heritage areas",
      languages: ["Tamil", "French", "English", "Hindi"],
      specialNotes: "Best explored on foot or bicycle. French Quarter is pedestrian-friendly."
    },
    {
      id: 10,
      name: "Leh Ladakh",
      location: "Jammu & Kashmir",
      rating: 4.8,
      category: "Adventure",
      timings: "24 Hours",
      entryFee: "Free (Permit required)",
      image: "https://images.unsplash.com/photo-1506905925346-14b1e52d7f9b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80", // Leh Ladakh mountains
      description: "A high-altitude desert region with stunning landscapes, ancient monasteries, and crystal-clear lakes. A paradise for adventure enthusiasts and nature lovers.",
      highlights: ["High Altitude Lakes", "Buddhist Monasteries", "Trekking", "Motorcycle Tours", "Photography", "Stargazing"],
      bestTime: {
        peak: "May to September",
        shoulder: "April, October",
        monsoon: "Not applicable (desert region)",
        off: "November to March (extreme cold, roads closed)"
      },
      nearbyAttractions: ["Pangong Lake", "Nubra Valley", "Khardung La"],
      duration: "7-10 days",
      accessibility: "Limited accessibility due to high altitude",
      languages: ["Ladakhi", "Hindi", "English"],
      specialNotes: "Inner line permit required. Acclimatization needed for high altitude. Best visited in summer months."
    },
    {
      id: 11,
      name: "Shimla",
      location: "Himachal Pradesh",
      rating: 4.4,
      category: "Hill Stations",
      timings: "24 Hours",
      entryFee: "Free",
      image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80", // Shimla hill station
      description: "The Queen of Hill Stations, Shimla offers colonial architecture, scenic views, and pleasant weather. A perfect summer retreat with toy train rides and shopping.",
      highlights: ["Toy Train", "Mall Road", "Colonial Architecture", "Scenic Views", "Shopping", "Trekking"],
      bestTime: {
        peak: "March to June",
        shoulder: "July to September",
        monsoon: "July to August (rainy but beautiful)",
        off: "December to February (snow season)"
      },
      nearbyAttractions: ["Kufri", "Chail", "Kasauli"],
      duration: "2-3 days",
      accessibility: "Limited accessibility in hilly areas",
      languages: ["Hindi", "English", "Pahari"],
      specialNotes: "Toy train from Kalka to Shimla is a UNESCO World Heritage Site. Best for summer vacations."
    },
    {
      id: 12,
      name: "Varanasi",
      location: "Uttar Pradesh",
      rating: 4.7,
      category: "Heritage",
      timings: "24 Hours",
      entryFee: "Free",
      image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80", // Varanasi ghats
      description: "The spiritual capital of India, Varanasi is one of the oldest continuously inhabited cities. Famous for its ghats, Ganga Aarti, and ancient temples.",
      highlights: ["Ganga Aarti", "Ancient Temples", "Ghats", "Spiritual Experience", "Boat Rides", "Street Food"],
      bestTime: {
        peak: "October to March",
        shoulder: "April to June",
        monsoon: "July to September",
        off: "Avoid extreme summer heat"
      },
      nearbyAttractions: ["Sarnath", "Allahabad", "Ayodhya"],
      duration: "2-3 days",
      accessibility: "Limited accessibility in old city areas",
      languages: ["Hindi", "English", "Sanskrit"],
      specialNotes: "Best experienced during Ganga Aarti at sunset. Respect local customs and traditions."
    }
  ];

  // Filter places based on search query
  const filteredPlaces = placesData.filter(place =>
    place.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    place.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
    place.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const categories = ["All", "Heritage", "Beach", "Hill Stations", "Adventure"];

  const toggleFavorite = (placeId: number) => {
    setFavorites(prev => 
      prev.includes(placeId) 
        ? prev.filter(id => id !== placeId)
        : [...prev, placeId]
    );
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      "Heritage": "bg-yellow-100 text-yellow-800",
      "Beach": "bg-blue-100 text-blue-800",
      "Nature": "bg-green-100 text-green-800",
      "Adventure": "bg-red-100 text-red-800"
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold hero-text mb-4">Tourist Places</h1>
          <p className="text-lg text-muted-foreground">
            Discover incredible destinations and plan your perfect trip
          </p>
        </div>

        {/* Search & Filters */}
        <Card className="mb-8 travel-shadow">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search destinations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              {/* Location Permission Button */}
              <div className="flex items-center gap-2">
                {locationPermission === 'granted' && userLocation ? (
                  <div className="flex items-center gap-2 text-green-600">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm">Location Active</span>
                  </div>
                ) : (
                  <Button
                    onClick={getUserLocation}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <MapPin className="w-4 h-4" />
                    {locationPermission === 'denied' ? 'Retry Location' : 'Get My Location'}
                  </Button>
                )}
              </div>
              
              <div className="flex gap-2 flex-wrap">
                {categories.map((category) => (
                  <Button key={category} variant="outline" size="sm">
                    {category}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Places Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlaces.map((place) => (
            <Card key={place.id} className="travel-shadow hover:travel-shadow-hover transition-smooth overflow-hidden">
              <div className="aspect-video overflow-hidden relative">
                <img 
                  src={place.image} 
                  alt={place.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 right-3 flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="w-8 h-8 p-0 bg-white/80"
                    onClick={() => toggleFavorite(place.id)}
                  >
                    <Heart 
                      className={`w-4 h-4 ${
                        favorites.includes(place.id) 
                          ? 'fill-red-500 text-red-500' 
                          : 'text-gray-600'
                      }`} 
                    />
                  </Button>
                  <Button size="sm" variant="outline" className="w-8 h-8 p-0 bg-white/80">
                    <Share className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-lg leading-tight">{place.name}</CardTitle>
                  <div className="flex items-center gap-1 shrink-0">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm font-medium">{place.rating}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    {place.location}
                  </div>
                  <Badge className={getCategoryColor(place.category)}>
                    {place.category}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {place.description}
                </p>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-blue-500" />
                    <span className="font-medium">Timings:</span>
                    <span className="text-muted-foreground">{place.timings}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">Entry Fee:</span>
                    <span className="text-success font-semibold">{place.entryFee}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">Best Time:</span>
                    <span className="text-muted-foreground">
                      {typeof place.bestTime === 'string' 
                        ? place.bestTime 
                        : place.bestTime?.peak || 'Check local conditions'
                      }
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {place.highlights.slice(0, 3).map((highlight) => (
                    <Badge key={highlight} variant="outline" className="text-xs">
                      {highlight}
                    </Badge>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button 
                        className="flex-1 travel-gradient-primary border-0 text-white"
                        onClick={() => {
                          fetchDirections(place);
                          fetchWeatherForPlace(place);
                        }}
                      >
                        <Navigation className="w-4 h-4 mr-2" />
                        Directions
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <Route className="w-5 h-5" />
                          Directions to {selectedPlace?.name}
                        </DialogTitle>
                      </DialogHeader>

                      {/* Weather Information */}
                      {weatherData && (
                        <Card className="mb-6">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="text-3xl">{weatherData.icon}</span>
                                <div>
                                  <h3 className="font-semibold text-lg">{weatherData.temperature}°C</h3>
                                  <p className="text-sm text-muted-foreground">{weatherData.condition}</p>
                                </div>
                              </div>
                              <div className="text-right text-sm text-muted-foreground">
                                <p>Feels like {weatherData.feelsLike}°C</p>
                                <p>Humidity: {weatherData.humidity}%</p>
                                <p>Wind: {weatherData.windSpeed} km/h</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Best Time to Visit */}
                      <Card className="mb-6">
                        <CardContent className="p-4">
                          <h3 className="font-semibold text-lg mb-2">Best Time to Visit</h3>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="font-medium text-green-600">Peak Season</p>
                              <p className="text-muted-foreground">{selectedPlace?.bestTime?.peak || 'October - March'}</p>
                            </div>
                            <div>
                              <p className="font-medium text-yellow-600">Shoulder Season</p>
                              <p className="text-muted-foreground">{selectedPlace?.bestTime?.shoulder || 'April - June'}</p>
                            </div>
                            <div>
                              <p className="font-medium text-blue-600">Monsoon</p>
                              <p className="text-muted-foreground">{selectedPlace?.bestTime?.monsoon || 'July - September'}</p>
                            </div>
                            <div>
                              <p className="font-medium text-purple-600">Off Season</p>
                              <p className="text-muted-foreground">{selectedPlace?.bestTime?.off || 'Varies by location'}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      
                      {loadingDirections ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                          <span className="ml-2">Getting directions...</span>
                        </div>
                      ) : directionsData ? (
                        <div className="space-y-6">
                          {/* Route Summary */}
                          <Card>
                            <CardHeader>
                              <CardTitle className="text-lg">Route Summary</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="text-center">
                                  <div className="text-2xl font-bold text-primary">{directionsData.distance}</div>
                                  <div className="text-sm text-muted-foreground">Distance</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-2xl font-bold text-primary">{directionsData.duration}</div>
                                  <div className="text-sm text-muted-foreground">Duration</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-2xl font-bold text-primary capitalize">{directionsData.mode}</div>
                                  <div className="text-sm text-muted-foreground">Mode</div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>

                          {/* Map Embed */}
                          <Card>
                            <CardHeader>
                              <CardTitle className="text-lg">Interactive Map</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="w-full h-80 rounded-lg overflow-hidden border-2 border-gray-200">
                                <iframe
                                  src={directionsData.embedUrl}
                                  width="100%"
                                  height="100%"
                                  style={{ border: 0 }}
                                  allowFullScreen
                                  loading="lazy"
                                  referrerPolicy="no-referrer-when-downgrade"
                                />
                              </div>
                              <div className="mt-4 flex flex-wrap gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => window.open(directionsData.mapUrl, '_blank')}
                                >
                                  <Navigation className="w-4 h-4 mr-2" />
                                  Open in Maps
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    const googleMapsUrl = `https://www.google.com/maps/dir/${directionsData.origin.coordinates.lat},${directionsData.origin.coordinates.lng}/${directionsData.destination.coordinates.lat},${directionsData.destination.coordinates.lng}`;
                                    window.open(googleMapsUrl, '_blank');
                                  }}
                                >
                                  <MapPin className="w-4 h-4 mr-2" />
                                  Google Maps
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    const shareText = `Check out directions to ${directionsData.destination.name} from ${directionsData.origin.name}! Distance: ${directionsData.distance}, Duration: ${directionsData.duration}`;
                                    if (navigator.share) {
                                      navigator.share({
                                        title: `Directions to ${directionsData.destination.name}`,
                                        text: shareText,
                                        url: directionsData.mapUrl
                                      });
                                    } else {
                                      navigator.clipboard.writeText(shareText + '\n' + directionsData.mapUrl);
                                      toast({
                                        title: "Copied to Clipboard",
                                        description: "Directions information has been copied!",
                                      });
                                    }
                                  }}
                                >
                                  <Share className="w-4 h-4 mr-2" />
                                  Share
                                </Button>
                              </div>
                            </CardContent>
                          </Card>

                          {/* Travel Mode Options */}
                          <Card>
                            <CardHeader>
                              <CardTitle className="text-lg">Travel Options</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                <Button 
                                  variant={directionsData.mode === 'driving' ? 'default' : 'outline'}
                                  size="sm"
                                  onClick={() => fetchDirections(selectedPlace, 'driving')}
                                >
                                  <Car className="w-4 h-4 mr-2" />
                                  Driving
                                </Button>
                                <Button 
                                  variant={directionsData.mode === 'walking' ? 'default' : 'outline'}
                                  size="sm"
                                  onClick={() => fetchDirections(selectedPlace, 'walking')}
                                >
                                  <User className="w-4 h-4 mr-2" />
                                  Walking
                                </Button>
                                <Button 
                                  variant={directionsData.mode === 'cycling' ? 'default' : 'outline'}
                                  size="sm"
                                  onClick={() => fetchDirections(selectedPlace, 'cycling')}
                                >
                                  <Bike className="w-4 h-4 mr-2" />
                                  Cycling
                                </Button>
                                <Button 
                                  variant={directionsData.mode === 'transit' ? 'default' : 'outline'}
                                  size="sm"
                                  onClick={() => fetchDirections(selectedPlace, 'transit')}
                                >
                                  <Route className="w-4 h-4 mr-2" />
                                  Transit
                                </Button>
                              </div>
                            </CardContent>
                          </Card>

                          {/* Instructions */}
                          <Card>
                            <CardHeader>
                              <CardTitle className="text-lg">Route Instructions</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-3">
                                {directionsData.instructions.map((instruction: string, index: number) => (
                                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                                    <div className="w-8 h-8 rounded-full bg-primary text-white text-sm font-semibold flex items-center justify-center mt-0.5 flex-shrink-0">
                                      {index + 1}
                                    </div>
                                    <p className="text-sm leading-relaxed">{instruction}</p>
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>

                          {/* Additional Information */}
                          <Card>
                            <CardHeader>
                              <CardTitle className="text-lg">Travel Tips</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <h4 className="font-semibold text-sm">Best Time to Travel</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {typeof selectedPlace?.bestTime === 'string' 
                                      ? selectedPlace.bestTime 
                                      : selectedPlace?.bestTime?.peak || "Check local weather conditions before traveling"
                                    }
                                  </p>
                                </div>
                                <div className="space-y-2">
                                  <h4 className="font-semibold text-sm">Entry Requirements</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {selectedPlace?.entryFee || "Check official website for current entry fees"}
                                  </p>
                                </div>
                                <div className="space-y-2">
                                  <h4 className="font-semibold text-sm">Opening Hours</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {selectedPlace?.timings || "Check official website for current timings"}
                                  </p>
                                </div>
                                <div className="space-y-2">
                                  <h4 className="font-semibold text-sm">Duration</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {selectedPlace?.duration || "Plan for 2-3 hours visit"}
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          Click "Directions" to get route information
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                  
                  <Button variant="outline" className="flex-1">
                    <Camera className="w-4 h-4 mr-2" />
                    Gallery
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Stats */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold mb-6">Explore by Category</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { name: "Heritage Sites", count: "120+", icon: "🏛️", color: "border-yellow-200" },
              { name: "Beach Destinations", count: "85+", icon: "🏖️", color: "border-blue-200" },
              { name: "Hill Stations", count: "95+", icon: "⛰️", color: "border-green-200" },
              { name: "Adventure Spots", count: "150+", icon: "🎒", color: "border-red-200" }
            ].map((stat) => (
              <Card key={stat.name} className={`cursor-pointer hover:travel-shadow-hover transition-smooth ${stat.color} border-2`}>
                <CardContent className="p-6 text-center">
                  <div className="text-4xl mb-2">{stat.icon}</div>
                  <h3 className="font-semibold text-lg">{stat.name}</h3>
                  <p className="text-2xl font-bold text-primary">{stat.count}</p>
                  <p className="text-sm text-muted-foreground">destinations</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default TouristPlaces;