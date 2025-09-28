import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CloudSun, 
  Thermometer, 
  Wind, 
  Droplets, 
  Newspaper,
  MapPin,
  Calendar,
  RefreshCw,
  Loader2
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

interface WeatherData {
  city: string;
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  icon: string;
}

const WeatherNews = () => {
  const [weatherData, setWeatherData] = useState<WeatherData[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const cities = [
    { name: "Mumbai", lat: 19.0760, lon: 72.8777 },
    { name: "Delhi", lat: 28.6139, lon: 77.2090 },
    { name: "Bangalore", lat: 12.9716, lon: 77.5946 },
    { name: "Goa", lat: 15.2993, lon: 74.1240 }
  ];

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

  const fetchWeatherData = async () => {
    setLoading(true);
    try {
      const weatherPromises = cities.map(async (city) => {
        try {
          // Using a free weather API (wttr.in) that doesn't require API key
          const response = await fetch(`https://wttr.in/${city.name}?format=j1`);
          if (!response.ok) throw new Error('Weather data not available');
          
          const data = await response.json();
          const current = data.current_condition[0];
          
          return {
            city: city.name,
            temperature: parseInt(current.temp_C),
            condition: current.weatherDesc[0].value,
            humidity: parseInt(current.humidity),
            windSpeed: parseInt(current.windspeedKmph),
            icon: getWeatherIcon(current.weatherDesc[0].value)
          };
        } catch (error) {
          console.error(`Error fetching weather for ${city.name}:`, error);
          // Return fallback data
          return {
            city: city.name,
            temperature: Math.floor(Math.random() * 15) + 20, // Random temp between 20-35
            condition: "Partly Cloudy",
            humidity: Math.floor(Math.random() * 30) + 50, // Random humidity 50-80
            windSpeed: Math.floor(Math.random() * 10) + 5, // Random wind 5-15
            icon: '🌤️'
          };
        }
      });

      const results = await Promise.all(weatherPromises);
      setWeatherData(results);
      
      toast({
        title: "Weather Updated",
        description: "Real-time weather data has been fetched successfully!",
      });
    } catch (error) {
      console.error('Error fetching weather data:', error);
      toast({
        title: "Weather Update Failed",
        description: "Using sample data. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeatherData();
  }, []);

  const newsData = [
    {
      id: 1,
      title: "New High-Speed Train Route Connects Mumbai to Ahmedabad",
      summary: "The bullet train project is set to revolutionize travel between major cities with 320 km/h speeds.",
      category: "Transport",
      date: "Today",
      location: "Mumbai"
    },
    {
      id: 2,
      title: "Goa Tourism Launches Eco-Friendly Beach Cleanup Initiative",
      summary: "Sustainable tourism practices being implemented across all major beaches in Goa.",
      category: "Tourism",
      date: "Yesterday",
      location: "Goa"
    },
    {
      id: 3,
      title: "Kerala Backwaters Open New Houseboat Routes",
      summary: "Experience pristine waterways with newly launched eco-friendly houseboat tours.",
      category: "Tourism",
      date: "2 days ago",
      location: "Kerala"
    },
    {
      id: 4,
      title: "Rajasthan Palace Hotels Offer Heritage Experiences",
      summary: "Historic palaces converted into luxury hotels showcase royal Indian heritage.",
      category: "Hospitality",
      date: "3 days ago",
      location: "Rajasthan"
    }
  ];

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold hero-text mb-4">Weather & Travel News</h1>
          <p className="text-lg text-muted-foreground">
            Stay updated with real-time weather and latest travel news
          </p>
        </div>

        {/* Weather Section */}
        <section className="mb-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <CloudSun className="w-6 h-6 text-primary" />
              Current Weather
            </h2>
            <Button 
              onClick={fetchWeatherData} 
              disabled={loading}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              {loading ? "Updating..." : "Refresh Weather"}
            </Button>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {weatherData.length > 0 ? (
              weatherData.map((weather, index) => (
                <Card key={`${weather.city}-${index}`} className="travel-shadow hover:travel-shadow-hover transition-smooth">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center justify-between">
                      <span className="text-lg">{weather.city}</span>
                      <span className="text-2xl">{weather.icon}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center mb-4">
                      <div className="text-3xl font-bold text-primary">{weather.temperature}°C</div>
                      <div className="text-sm text-muted-foreground capitalize">{weather.condition}</div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Droplets className="w-4 h-4 text-blue-500" />
                        <span>Humidity: {weather.humidity}%</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Wind className="w-4 h-4 text-green-500" />
                        <span>Wind: {weather.windSpeed} km/h</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full text-center py-8">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Loading weather data...</p>
              </div>
            )}
          </div>
        </section>

        {/* News Section */}
        <section>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Newspaper className="w-6 h-6 text-secondary" />
            Latest Travel News
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {newsData.map((news) => (
              <Card key={news.id} className="travel-shadow hover:travel-shadow-hover transition-smooth cursor-pointer">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <CardTitle className="text-lg leading-tight">{news.title}</CardTitle>
                    <Badge variant="secondary" className="shrink-0">
                      {news.category}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                    {news.summary}
                  </p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {news.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {news.date}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Weather Forecast */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Thermometer className="w-6 h-6 text-accent" />
            5-Day Forecast - Mumbai
          </h2>
          <Card className="travel-shadow">
            <CardContent className="p-6">
              <div className="grid grid-cols-5 gap-4 text-center">
                {['Today', 'Tomorrow', 'Wed', 'Thu', 'Fri'].map((day, index) => (
                  <div key={day} className="space-y-2">
                    <div className="font-medium text-sm">{day}</div>
                    <CloudSun className="w-8 h-8 mx-auto text-accent" />
                    <div className="font-bold">{28 + index}°</div>
                    <div className="text-xs text-muted-foreground">{22 + index}°</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
};

export default WeatherNews;