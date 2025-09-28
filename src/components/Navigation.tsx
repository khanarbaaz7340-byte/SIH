import { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { 
  Bot, 
  CloudSun, 
  Hotel, 
  MapPin, 
  Menu, 
  X, 
  User,
  LogOut,
  Plane,
  DollarSign,
  AlertTriangle,
  Settings,
  UserCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>("");
  const navigate = useNavigate();
  const profileRef = useRef<HTMLDivElement>(null);
  
  const isLoggedIn = !!user;

  // Load avatar from profile and subscribe to changes
  useEffect(() => {
    if (!user) {
      setAvatarUrl(null);
      setUserName("");
      return;
    }

    const loadProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('avatar_url, full_name')
        .eq('user_id', user.id)
        .single();
      setAvatarUrl(data?.avatar_url ?? null);
      setUserName(data?.full_name || user.email?.split('@')[0] || 'User');
    };

    loadProfile();

    const channel = supabase
      .channel('profile-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `user_id=eq.${user.id}` }, (payload) => {
        const profileData = payload.new as { avatar_url?: string; full_name?: string };
        if (profileData?.avatar_url) setAvatarUrl(profileData.avatar_url);
        if (profileData?.full_name) setUserName(profileData.full_name);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const navigationItems = [
    { href: "/smart-travel", label: "Smart Travel", icon: Bot },
    { href: "/ai-assistant", label: "AI Assistant", icon: Bot },
    { href: "/weather-news", label: "Weather", icon: CloudSun },
    { href: "/hotels", label: "Hotels", icon: Hotel },
    { href: "/places", label: "Places", icon: MapPin },
    { href: "/transport", label: "Transport", icon: Plane },
    { href: "/expense-tracker", label: "Expenses", icon: DollarSign },
    { href: "/emergency", label: "Emergency", icon: AlertTriangle },
  ];

  const handleAuthClick = async () => {
    if (isLoggedIn) {
      await signOut();
      navigate("/");
    } else {
      navigate("/login");
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-effect border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <NavLink to="/" className="flex items-center space-x-2 group flex-shrink-0">
            <div className="w-10 h-10 travel-gradient-primary rounded-lg flex items-center justify-center transition-smooth group-hover:scale-110">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold font-poppins hero-text">
              TravelSmart
            </span>
          </NavLink>

          {/* Desktop Navigation - Center */}
          <div className="hidden lg:flex items-center space-x-1 flex-1 justify-center max-w-4xl">
            {navigationItems.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  cn(
                    "flex items-center space-x-1 px-2 py-2 rounded-lg text-sm font-medium transition-smooth whitespace-nowrap",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                  )
                }
              >
                <item.icon className="w-4 h-4" />
                <span className="hidden xl:inline">{item.label}</span>
              </NavLink>
            ))}
          </div>

          {/* Desktop Navigation - Compact for medium screens */}
          <div className="hidden md:flex lg:hidden items-center space-x-1 flex-1 justify-center max-w-3xl">
            {navigationItems.slice(0, 6).map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  cn(
                    "flex items-center space-x-1 px-2 py-2 rounded-lg text-sm font-medium transition-smooth",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                  )
                }
                title={item.label}
              >
                <item.icon className="w-4 h-4" />
              </NavLink>
            ))}
          </div>

          {/* Auth Button */}
          <div className="hidden md:flex items-center space-x-4 flex-shrink-0">
            {isLoggedIn ? (
              <div className="relative" ref={profileRef}>
                <Button 
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  variant="outline"
                  size="sm"
                  className="transition-smooth"
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="avatar" className="w-6 h-6 rounded-full mr-2 object-cover" />
                  ) : (
                    <UserCircle className="w-4 h-4 mr-1" />
                  )}
                  <span className="hidden lg:inline">
                    {userName || 'Profile'}
                  </span>
                </Button>
                
                {/* Profile Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border">
                    <div className="px-4 py-2 text-sm text-gray-700 border-b">
                      <div className="font-medium">{userName}</div>
                      <div className="text-xs text-gray-500">{user?.email}</div>
                    </div>
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        navigate('/profile');
                      }}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <User className="w-4 h-4 mr-2" />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Settings
                    </button>
                    <button
                      onClick={async () => {
                        setIsProfileOpen(false);
                        await handleAuthClick();
                      }}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Button 
                onClick={handleAuthClick}
                variant="default"
                size="sm"
                className="transition-smooth"
              >
                <User className="w-4 h-4 mr-1" />
                <span className="hidden lg:inline">Login</span>
              </Button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden pb-4">
            <div className="flex flex-col space-y-2">
              {navigationItems.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-smooth",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-muted"
                    )
                  }
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
              <div className="pt-2 border-t">
                {isLoggedIn ? (
                  <div className="space-y-2">
                    <div className="px-3 py-2 text-sm text-gray-600">
                      <div className="font-medium">{userName}</div>
                      <div className="text-xs text-gray-500">{user?.email}</div>
                    </div>
                    <Button 
                      onClick={() => {
                        navigate('/profile');
                        setIsMenuOpen(false);
                      }}
                      variant="outline"
                      className="w-full transition-smooth"
                    >
                      <User className="w-4 h-4 mr-2" />
                      Profile
                    </Button>
                    <Button 
                      onClick={() => {
                        navigate('/settings');
                        setIsMenuOpen(false);
                      }}
                      variant="outline"
                      className="w-full transition-smooth"
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Settings
                    </Button>
                    <Button 
                      onClick={async () => {
                        await handleAuthClick();
                        setIsMenuOpen(false);
                      }}
                      variant="outline"
                      className="w-full transition-smooth"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </Button>
                  </div>
                ) : (
                  <Button 
                    onClick={() => {
                      handleAuthClick();
                      setIsMenuOpen(false);
                    }}
                    variant="default"
                    className="w-full transition-smooth"
                  >
                    <User className="w-4 h-4 mr-2" />
                    Login
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;