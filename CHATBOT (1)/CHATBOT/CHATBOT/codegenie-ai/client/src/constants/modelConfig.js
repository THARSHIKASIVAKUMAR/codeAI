import * as sharedModelsRaw from 'shared/constants/models.js';

const sharedModels = sharedModelsRaw.default || sharedModelsRaw;

const {
  MODEL_CATALOG,
  PROVIDERS,
  listProviderIds,
} = sharedModels;

export const AVAILABLE_MODELS = MODEL_CATALOG;
export const PROVIDER_CONFIG = PROVIDERS;
export const CONFIGURABLE_PROVIDER_IDS = listProviderIds();
