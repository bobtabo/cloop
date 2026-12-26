import { Hono } from 'hono';

import { WeatherController, type WeatherControllerDeps } from '../controller/weather-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/** 気象のルート（#35）。 */
export function weatherRoute(deps: WeatherControllerDeps & { authenticate: Authenticator }) {
  const controller = new WeatherController(deps);
  return new Hono<AppEnv>().get('/weather/forecast', deps.authenticate, validate('getWeatherForecast'), (c) =>
    controller.forecast(c),
  );
}
