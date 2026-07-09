/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";

interface ForecastDay {
  date: string;
  avgTemp: number;
}

interface ZoneWeather {
  zone: string;
  city: string;
  temperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  condition: string;
  icon: string;
  recommendation: string;
  isHot: boolean;
  isRainy: boolean;
  forecast: ForecastDay[];
}

const ZONE_COORDINATES = [
  { zone: "Nord", city: "Saint-Louis", latitude: 16.0179, longitude: -16.4896, color: "#3B82F6" },
  { zone: "Ouest", city: "Dakar", latitude: 14.6928, longitude: -17.4467, color: "#10B981" },
  { zone: "Est", city: "Tambacounda", latitude: 13.7701, longitude: -13.6673, color: "#F59E0B" },
  { zone: "Sud", city: "Ziguinchor", latitude: 12.5833, longitude: -16.2719, color: "#EF4444" },
];

const CACHE_KEY = "hiswaca_weather_cache";
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Legend as RechartsLegend, ReferenceLine 
} from "recharts";

const getWeatherCondition = (code: number): { text: string; icon: string; isRainy: boolean } => {
  if (code === 0) return { text: "Ensoleillé", icon: "fa-sun text-warning", isRainy: false };
  if ([1, 2, 3].includes(code)) return { text: "Partiellement nuageux", icon: "fa-cloud-sun text-secondary", isRainy: false };
  if ([45, 48].includes(code)) return { text: "Brouillard", icon: "fa-smog text-secondary", isRainy: false };
  if ([51, 53, 55].includes(code)) return { text: "Bruine légère", icon: "fa-cloud-rain text-info", isRainy: true };
  if ([61, 63, 65].includes(code)) return { text: "Pluie", icon: "fa-cloud-showers-heavy text-primary", isRainy: true };
  if ([71, 73, 75].includes(code)) return { text: "Neige", icon: "fa-snowflake text-info", isRainy: false };
  if ([80, 81, 82].includes(code)) return { text: "Averses de pluie", icon: "fa-cloud-showers-water text-primary", isRainy: true };
  if ([95, 96, 99].includes(code)) return { text: "Orage", icon: "fa-cloud-bolt text-danger", isRainy: true };
  return { text: "Nuageux", icon: "fa-cloud text-secondary", isRainy: false };
};

const getOperationalRecommendation = (temp: number, isRainy: boolean, wind: number): { text: string; isWarning: boolean } => {
  if (isRainy) {
    return { 
      text: "Précipitations : Risque d'interruption de la collecte. Sécurisez les tablettes/fiches papier sous abri.", 
      isWarning: true 
    };
  }
  if (temp >= 38) {
    return { 
      text: "Alerte Canicule : Températures extrêmes. Privilégiez les enquêtes matinales et hydratez-vous impérativement.", 
      isWarning: true 
    };
  }
  if (temp >= 32) {
    return { 
      text: "Forte chaleur : Planifiez des pauses régulières à l'ombre et assurez l'hydratation des équipes terrain.", 
      isWarning: false 
    };
  }
  if (wind >= 25) {
    return { 
      text: "Vent modéré/fort : Attention à la poussière ou aux débris lors des déplacements inter-ménages.", 
      isWarning: false 
    };
  }
  return { 
    text: "Conditions climatiques idéales : Excellentes opportunités pour maximiser les objectifs de collecte du jour !", 
    isWarning: false 
  };
};

export default function WeatherWidget() {
  const [weatherData, setWeatherData] = useState<ZoneWeather[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isCached, setIsCached] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [showTrend, setShowTrend] = useState<boolean>(false);

  const fetchWeather = async (forceRefresh: boolean = false) => {
    try {
      setLoading(true);
      setError(null);

      const cached = localStorage.getItem(CACHE_KEY);
      if (cached && !forceRefresh) {
        try {
          const { data, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_DURATION) {
            setWeatherData(data);
            setLastUpdated(new Date(timestamp));
            setIsCached(true);
            setLoading(false);
            return;
          }
        } catch (e) {
          console.warn("Weather cache parsing failed", e);
        }
      }

      const lats = ZONE_COORDINATES.map(c => c.latitude).join(",");
      const lons = ZONE_COORDINATES.map(c => c.longitude).join(",");
      
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=Africa/Dakar&forecast_days=5`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Impossible de récupérer les prévisions météo.");
      }
      
      const rawData = await response.json();
      const isMulti = Array.isArray(rawData);
      
      const processed: ZoneWeather[] = ZONE_COORDINATES.map((coord, index) => {
        const item = isMulti ? rawData[index] : rawData;
        const current = item.current;
        const daily = item.daily;
        
        const temp = Math.round(current.temperature_2m);
        const hum = Math.round(current.relative_humidity_2m);
        const wind = Math.round(current.wind_speed_10m);
        const code = current.weather_code;
        
        const cond = getWeatherCondition(code);
        const rec = getOperationalRecommendation(temp, cond.isRainy, wind);
        
        // Process forecast
        const forecast: ForecastDay[] = daily.time.map((time: string, idx: number) => ({
          date: new Date(time).toLocaleDateString("fr-FR", { weekday: 'short', day: 'numeric' }),
          avgTemp: Math.round((daily.temperature_2m_max[idx] + daily.temperature_2m_min[idx]) / 2)
        }));
        
        return {
          zone: coord.zone,
          city: coord.city,
          temperature: temp,
          humidity: hum,
          windSpeed: wind,
          weatherCode: code,
          condition: cond.text,
          icon: cond.icon,
          recommendation: rec.text,
          isHot: temp >= 38,
          isRainy: cond.isRainy,
          forecast
        };
      });

      setWeatherData(processed);
      setLastUpdated(new Date());
      setIsCached(false);
      
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        data: processed,
        timestamp: Date.now()
      }));

    } catch (err: any) {
      console.warn("Error loading weather data:", err);
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        try {
          const { data, timestamp } = JSON.parse(cached);
          setWeatherData(data);
          setLastUpdated(new Date(timestamp));
          setIsCached(true);
          setError("Échec de l'actualisation. Affichage des données de sauvegarde.");
        } catch (e) {
          setError("Une erreur est survenue lors du chargement des informations météo.");
        }
      } else {
        setError("Impossible de charger les conditions climatiques terrain en temps réel.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather();
    const interval = setInterval(() => {
      fetchWeather(true);
    }, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Format data for Recharts
  const chartData = useMemo(() => {
    if (weatherData.length === 0) return [];
    
    // Assume all zones have same forecast dates
    const dates = weatherData[0].forecast.map(f => f.date);
    
    return dates.map((date, idx) => {
      const dataPoint: any = { date };
      weatherData.forEach(zone => {
        dataPoint[zone.zone] = zone.forecast[idx].avgTemp;
      });
      return dataPoint;
    });
  }, [weatherData]);

  if (loading && weatherData.length === 0) {
    return (
      <div className="card border-0 shadow-sm p-4 bg-white mb-4" style={{ borderRadius: "16px" }}>
        <div className="d-flex align-items-center gap-2 text-secondary justify-content-center py-4">
          <div className="spinner-border spinner-border-sm text-info" role="status"></div>
          <span className="small font-weight-semibold">Chargement des conditions météo des zones d'enquêtes...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm p-4 bg-white mb-4" style={{ borderRadius: "16px" }}>
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 pb-2 border-bottom">
        <div>
          <h3 className="h6 font-weight-bold text-dark mb-1 d-flex align-items-center gap-2">
            <i className="fa-solid fa-cloud-sun text-info"></i>
            Conditions Climatologiques Terrain HISWACA (Sénégal)
          </h3>
          <p className="text-secondary text-xxs mb-0">
            Météo publique en temps réel pour optimiser le déploiement opérationnel des enquêteurs terrain.
          </p>
        </div>
        
        <div className="d-flex align-items-center gap-2.5">
          {lastUpdated && (
            <span className="text-muted" style={{ fontSize: "10px" }}>
              {isCached ? "📁 En cache : " : "🔄 Actualisé : "}
              {lastUpdated.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          
          <button 
            className="btn btn-light btn-xs p-1 px-2 border rounded shadow-xs d-flex align-items-center gap-1" 
            onClick={() => fetchWeather(true)} 
            title="Rafraîchir les prévisions météo manuellement"
            disabled={loading}
          >
            <i className={`fa-solid fa-arrows-rotate ${loading ? "fa-spin" : ""}`}></i>
            <span className="d-none d-sm-inline">Actualiser</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning p-2 mb-3 text-xxs border-0 d-flex align-items-center gap-2" style={{ borderRadius: "8px" }}>
          <i className="fa-solid fa-triangle-exclamation"></i>
          <span>{error}</span>
        </div>
      )}

      {/* Current Weather Cards */}
      <div className="row g-3 mb-4">
        {weatherData.map((item) => (
          <div key={item.zone} className="col-12 col-md-6 col-lg-3">
            <div 
              className="p-3 rounded-4 h-100 d-flex flex-column justify-content-between border"
              style={{
                backgroundColor: item.isHot ? "#FFF5F5" : item.isRainy ? "#F0F7FF" : "#F8FAFC",
                borderColor: item.isHot ? "#FEB2B2" : item.isRainy ? "#BEE3F8" : "#E2E8F0",
                transition: "all 0.2s ease-in-out",
              }}
            >
              <div>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex flex-column">
                    <span 
                      className="text-uppercase tracking-wider font-weight-bold text-muted"
                      style={{ fontSize: "9px" }}
                    >
                      Zone {item.zone}
                    </span>
                    <strong className="text-dark text-sm">{item.city}</strong>
                  </div>
                  <i className={`fa-solid ${item.icon} fa-lg`}></i>
                </div>

                <div className="d-flex align-items-baseline gap-2 mb-2">
                  <span className="h4 font-weight-extrabold text-dark mb-0">{item.temperature}°C</span>
                  <span className="text-secondary font-weight-semibold text-xxs bg-white border px-1.5 py-0.5 rounded shadow-2xs">
                    {item.condition}
                  </span>
                </div>

                <div className="d-flex justify-content-between gap-3 text-xxs text-muted mb-2 border-top border-bottom border-light py-1.5">
                  <span className="d-flex align-items-center gap-1">
                    <i className="fa-solid fa-droplet text-info opacity-75"></i>
                    {item.humidity}% Humidité
                  </span>
                  <span className="d-flex align-items-center gap-1">
                    <i className="fa-solid fa-wind text-secondary opacity-75"></i>
                    {item.windSpeed} km/h
                  </span>
                </div>
              </div>

              <div 
                className="p-2 rounded mt-1"
                style={{
                  backgroundColor: item.isHot ? "#FED7D7" : item.isRainy ? "#EBF8FF" : "#EDF2F7",
                  color: item.isHot ? "#9B2C2C" : item.isRainy ? "#2B6CB0" : "#4A5568",
                  fontSize: "10.5px",
                  lineHeight: "1.3"
                }}
              >
                <div className="font-weight-bold mb-0.5 d-flex align-items-center gap-1">
                  <i className={`fa-solid ${item.isHot || item.isRainy ? "fa-circle-exclamation" : "fa-shield-halved"}`}></i>
                  <span>Conseil Terrain :</span>
                </div>
                <p className="mb-0 text-justify">{item.recommendation}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Trend Chart Section */}
      <div className="p-3 bg-light bg-opacity-50 rounded-4 border border-light">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 mb-4">
          <div className="d-flex align-items-center gap-2">
            <div className="bg-primary bg-opacity-10 p-2 rounded-3">
              <i className="fa-solid fa-chart-line text-primary text-xs"></i>
            </div>
            <span className="text-xs font-weight-bold text-dark">Tendance des températures moyennes (°C) - 5 prochains jours</span>
          </div>
          <div className="d-flex flex-wrap gap-2 gap-sm-3">
            {ZONE_COORDINATES.map(z => (
              <div key={z.zone} className="d-flex align-items-center gap-1.5">
                <span className="rounded-circle" style={{ width: "8px", height: "8px", backgroundColor: z.color }}></span>
                <span className="text-xxs text-secondary font-weight-medium">{z.zone}</span>
              </div>
            ))}
          </div>
        </div>
        
        <div style={{ height: "260px", width: "100%" }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 30, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis 
                dataKey="date" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b', fontWeight: 500 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#64748b', fontWeight: 500 }}
                domain={['dataMin - 2', 'dataMax + 2']}
              />
              <RechartsTooltip 
                contentStyle={{ 
                  borderRadius: '12px', 
                  border: 'none', 
                  boxShadow: '0 8px 16px rgba(0,0,0,0.1)',
                  fontSize: '11px',
                  fontWeight: '600'
                }}
              />
              <ReferenceLine 
                y={38} 
                stroke="#ef4444" 
                strokeDasharray="3 3" 
                strokeWidth={2}
                label={{ position: 'insideTopRight', value: 'Seuil Critique', fill: '#ef4444', fontSize: 10, fontWeight: 'bold' }} 
              />
              {ZONE_COORDINATES.map(zone => (
                <Line
                  key={zone.zone}
                  type="monotone"
                  dataKey={zone.zone}
                  stroke={zone.color}
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        <div className="mt-4 p-2.5 bg-white rounded-3 border d-flex align-items-center gap-3 shadow-sm">
          <div className="bg-danger bg-opacity-10 p-2 rounded-circle">
            <i className="fa-solid fa-temperature-arrow-up text-danger text-xs"></i>
          </div>
          <p className="text-xxs text-secondary mb-0">
            <strong>Alerte Opérationnelle :</strong> La ligne pointillée rouge à <strong className="text-danger">38°C</strong> marque le seuil d'alerte canicule HISWACA. Les superviseurs sont invités à suspendre les activités de collecte entre 12h et 16h en cas de dépassement.
          </p>
        </div>
      </div>
    </div>
  );
}

