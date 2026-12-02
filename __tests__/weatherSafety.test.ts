import {
  getDrivingRecommendations,
  getWeatherConditionInfo,
} from '../src/utils/weatherSafety';

describe('weatherSafety', () => {
  test('maps WMO weather codes to labels and icons', () => {
    expect(getWeatherConditionInfo(0).label).toBe('Clear Sky');
    expect(getWeatherConditionInfo(45).label).toBe('Fog');
    expect(getWeatherConditionInfo(95).label).toBe('Thunderstorm');
  });

  test('returns normal recommendation for clear calm conditions', () => {
    const recs = getDrivingRecommendations({
      weatherCode: 0,
      temperatureC: 22,
      windSpeedKmh: 10,
      visibilityMeters: 10000,
      precipitationMm: 0,
      precipitationProbability: 5,
    });
    expect(recs).toHaveLength(1);
    expect(recs[0].id).toBe('normal');
    expect(recs[0].severity).toBe('low');
  });

  test('detects rain, fog, snow/ice, heavy rain, and strong winds', () => {
    const rainRecs = getDrivingRecommendations({
      weatherCode: 61,
      temperatureC: 15,
      windSpeedKmh: 15,
      visibilityMeters: 8000,
      precipitationMm: 1.5,
    });
    expect(rainRecs.some(r => r.id === 'rain')).toBe(true);

    const stormRecs = getDrivingRecommendations({
      weatherCode: 65,
      temperatureC: 14,
      windSpeedKmh: 50,
      visibilityMeters: 600,
      precipitationMm: 8,
    });
    expect(stormRecs.some(r => r.id === 'heavy-rain')).toBe(true);
    expect(stormRecs.some(r => r.id === 'fog-visibility')).toBe(true);
    expect(stormRecs.some(r => r.id === 'strong-wind')).toBe(true);

    const snowRecs = getDrivingRecommendations({
      weatherCode: 73,
      temperatureC: 0,
      windSpeedKmh: 12,
      visibilityMeters: 2000,
      precipitationMm: 2,
    });
    expect(snowRecs.some(r => r.id === 'snow-ice')).toBe(true);
  });
});
