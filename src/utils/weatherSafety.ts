// src/utils/weatherSafety.ts

export type SafetySeverity = 'high' | 'moderate' | 'low';

export interface DrivingRecommendation {
  id: string;
  severity: SafetySeverity;
  title: string;
  advice: string;
  icon: string;
}

export interface WeatherConditionInfo {
  label: string;
  icon: string;
}

export interface WeatherSafetyInput {
  weatherCode: number;
  temperatureC: number;
  windSpeedKmh: number;
  visibilityMeters: number;
  precipitationMm: number;
  precipitationProbability?: number;
}

/**
 * Maps WMO Weather Interpretation Codes (WW) from Open-Meteo
 * to human-readable labels and MaterialCommunityIcons names.
 */
export function getWeatherConditionInfo(code: number): WeatherConditionInfo {
  if (code === 0) return { label: 'Clear Sky', icon: 'weather-sunny' };
  if (code === 1) return { label: 'Mainly Clear', icon: 'weather-partly-cloudy' };
  if (code === 2) return { label: 'Partly Cloudy', icon: 'weather-partly-cloudy' };
  if (code === 3) return { label: 'Overcast', icon: 'weather-cloudy' };
  if (code === 45 || code === 48) return { label: 'Fog', icon: 'weather-fog' };
  if (code >= 51 && code <= 55) return { label: 'Drizzle', icon: 'weather-rainy' };
  if (code === 56 || code === 57) return { label: 'Freezing Drizzle', icon: 'weather-snowy-rainy' };
  if (code === 61 || code === 63) return { label: 'Rain', icon: 'weather-rainy' };
  if (code === 65) return { label: 'Heavy Rain', icon: 'weather-pouring' };
  if (code === 66 || code === 67) return { label: 'Freezing Rain', icon: 'weather-snowy-rainy' };
  if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'weather-snowy' };
  if (code === 80 || code === 81) return { label: 'Rain Showers', icon: 'weather-rainy' };
  if (code === 82) return { label: 'Violent Rain Showers', icon: 'weather-pouring' };
  if (code === 85 || code === 86) return { label: 'Snow Showers', icon: 'weather-snowy-heavy' };
  if (code >= 95 && code <= 99) return { label: 'Thunderstorm', icon: 'weather-lightning-rainy' };
  return { label: 'Variable Weather', icon: 'weather-partly-cloudy' };
}

/**
 * Deterministic rule-based driving safety recommendation engine.
 * All recommendations are precautionary advice, not confirmed road conditions.
 */
export function getDrivingRecommendations(input: WeatherSafetyInput): DrivingRecommendation[] {
  const recommendations: DrivingRecommendation[] = [];
  const {
    weatherCode,
    temperatureC,
    windSpeedKmh,
    visibilityMeters,
    precipitationMm,
    precipitationProbability = 0,
  } = input;

  const isSnowOrIce =
    [56, 57, 66, 67, 71, 73, 75, 77, 85, 86].includes(weatherCode) ||
    (temperatureC <= 1 && (precipitationMm > 0 || precipitationProbability >= 40));

  const isHeavyRainOrStorm =
    [65, 82, 95, 96, 99].includes(weatherCode) || precipitationMm >= 5;

  const isRain =
    !isHeavyRainOrStorm &&
    ([51, 53, 55, 61, 63, 80, 81].includes(weatherCode) ||
      precipitationMm > 0 ||
      precipitationProbability >= 60);

  const isFogOrLowVis = [45, 48].includes(weatherCode) || visibilityMeters < 1000;
  const isStrongWind = windSpeedKmh >= 40;

  if (isSnowOrIce) {
    recommendations.push({
      id: 'snow-ice',
      severity: 'high',
      title: 'Snow or Ice Risk',
      advice:
        'Possible loss of traction and icy surfaces. Avoid unnecessary travel, brake gently, and maintain extra stopping distance.',
      icon: 'snowflake-alert',
    });
  }

  if (isHeavyRainOrStorm) {
    recommendations.push({
      id: 'heavy-rain',
      severity: 'high',
      title: 'Heavy Rain & Flooding Risk',
      advice:
        'Potential localized flooding and hydroplaning. Avoid flooded roads, reduce speed significantly, and keep headlights on.',
      icon: 'weather-pouring',
    });
  }

  if (isFogOrLowVis) {
    recommendations.push({
      id: 'fog-visibility',
      severity: 'high',
      title: 'Reduced Visibility',
      advice:
        'Fog or low visibility detected. Use low-beam headlights, avoid high beams, and increase following distance.',
      icon: 'weather-fog',
    });
  }

  if (isRain) {
    recommendations.push({
      id: 'rain',
      severity: 'moderate',
      title: 'Wet & Slippery Roads',
      advice:
        'Possible slippery road surfaces. Reduce speed, avoid sudden braking, and increase following distance.',
      icon: 'car-traction-control',
    });
  }

  if (isStrongWind) {
    recommendations.push({
      id: 'strong-wind',
      severity: windSpeedKmh >= 60 ? 'high' : 'moderate',
      title: 'Strong Winds',
      advice:
        'Exercise caution on exposed roads, coastal highways, and bridges. Keep both hands firmly on the steering wheel.',
      icon: 'weather-windy',
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: 'normal',
      severity: 'low',
      title: 'Favorable Driving Conditions',
      advice:
        'No severe weather hazards detected. Continue following speed limits, wear seatbelts, and stay alert.',
      icon: 'shield-check-outline',
    });
  }

  return recommendations;
}
