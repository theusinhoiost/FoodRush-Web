import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { keepTypedValues } from './app/core/utils/typed-values';

const restoreTypedValues = keepTypedValues(document);

bootstrapApplication(App, appConfig)
  .then(restoreTypedValues)
  .catch((err) => console.error(err));
