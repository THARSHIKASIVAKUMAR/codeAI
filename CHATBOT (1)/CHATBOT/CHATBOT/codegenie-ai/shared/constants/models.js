/**
 * CodeGenie AI - Shared provider and model catalog.
 * This file is consumed by both the backend router and the client UI.
 */

const PROVIDERS = {
  auto: {
    id: 'auto',
    label: 'Smart Router',
    keyStorageKey: null,
    envKeys: [],
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    keyStorageKey: 'gemini',
    envKeys: ['GEMINI_API_KEY', 'GEMINI_API_KEYS'],
  },
  huggingface: {
    id: 'huggingface',
    label: 'Hugging Face',
    keyStorageKey: 'huggingface',
    envKeys: ['HUGGING_FACE_API_KEY', 'HF_API_KEY'],
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    keyStorageKey: 'openai',
    envKeys: ['OPENAI_API_KEY'],
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic',
    keyStorageKey: 'anthropic',
    envKeys: ['ANTHROPIC_API_KEY'],
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    keyStorageKey: 'deepseek',
    envKeys: ['DEEPSEEK_API_KEY'],
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama',
    keyStorageKey: null,
    envKeys: [],
  },
  pollinations: {
    id: 'pollinations',
    label: 'Pollinations AI',
    keyStorageKey: null,
    envKeys: [],
  },
  groq: {
    id: 'groq',
    label: 'Groq Cloud',
    keyStorageKey: 'groq',
    envKeys: ['GROQ_API_KEY'],
  },
};

const MODEL_CATALOG = [
  {
    id: 'auto',
    label: 'Auto (Best Available)',
    provider: 'auto',
    providerLabel: 'Smart Router',
    type: 'auto',
    description: 'Routes each prompt to the best provider that is actually configured and available.',
    color: '#22c55e',
    icon: 'fas fa-wand-magic-sparkles',
    requiresKey: false,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'gemini',
    label: 'Gemini 1.5 Flash',
    provider: 'gemini',
    providerLabel: 'Google Gemini',
    type: 'cloud',
    description: 'Fast Gemini coding and explanation model.',
    color: '#4285F4',
    icon: 'fas fa-bolt',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'gemini-pro',
    label: 'Gemini 1.5 Pro',
    provider: 'gemini',
    providerLabel: 'Google Gemini',
    type: 'cloud',
    description: 'Higher-depth Gemini model for complex planning and implementation.',
    color: '#8b5cf6',
    icon: 'fas fa-brain',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'gemini-2.0-flash',
    label: 'Gemini 2.0 Flash',
    provider: 'gemini',
    providerLabel: 'Google Gemini',
    type: 'cloud',
    description: 'Ultra-fast next-generation Gemini 2.0 model.',
    color: '#4f46e5',
    icon: 'fas fa-star',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'gemini-3-flash-preview',
    label: 'Gemini 3 Flash Preview',
    provider: 'gemini',
    providerLabel: 'Google Gemini',
    type: 'cloud',
    description: 'Cutting-edge Gemini 3 preview with superior coding capabilities.',
    color: '#0ea5e9',
    icon: 'fas fa-rocket',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'gemma-3-27b-it',
    label: 'Gemma 3 27B',
    provider: 'gemini',
    providerLabel: 'Google Gemini',
    type: 'cloud',
    description: 'High-performance open-model from Google, excellent for code edits.',
    color: '#34d399',
    icon: 'fas fa-gem',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'gemma-3-4b-it',
    label: 'Gemma 3 4B',
    provider: 'gemini',
    providerLabel: 'Google Gemini',
    type: 'cloud',
    description: 'Fast, lightweight Gemma 3 model for quick coding tasks.',
    color: '#10b981',
    icon: 'fas fa-bolt',
    requiresKey: true,
    capabilities: ['code'],
  },
  {
    id: 'hf-deepseek',
    label: 'DeepSeek R1 (HF)',
    provider: 'huggingface',
    providerLabel: 'Hugging Face',
    type: 'cloud',
    description: 'DeepSeek reasoning model served through Hugging Face Inference.',
    color: '#00C4FF',
    icon: 'fas fa-brain',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'hf-mistral',
    label: 'Mistral 7B (HF)',
    provider: 'huggingface',
    providerLabel: 'Hugging Face',
    type: 'cloud',
    description: 'Fast Mistral instruct model on Hugging Face.',
    color: '#FF7000',
    icon: 'fas fa-wind',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'hf-llama3',
    label: 'Llama 3 8B (HF)',
    provider: 'huggingface',
    providerLabel: 'Hugging Face',
    type: 'cloud',
    description: 'Meta Llama 3 Instruct through Hugging Face.',
    color: '#0668E1',
    icon: 'fas fa-face-smile',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'hf-qwen2.5',
    label: 'Qwen 2.5 Coder 32B (HF)',
    provider: 'huggingface',
    providerLabel: 'Hugging Face',
    type: 'cloud',
    description: 'Qwen2.5 Coder 32B Instruct through Hugging Face.',
    color: '#FF6A00',
    icon: 'fas fa-code',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'gpt-4o',
    label: 'GPT-4o',
    provider: 'openai',
    providerLabel: 'OpenAI',
    type: 'cloud',
    description: 'Balanced OpenAI flagship model for coding tasks.',
    color: '#10a37f',
    icon: 'fas fa-robot',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'gpt-4o-mini',
    label: 'GPT-4o Mini',
    provider: 'openai',
    providerLabel: 'OpenAI',
    type: 'cloud',
    description: 'Fast and inexpensive OpenAI coding model.',
    color: '#34d399',
    icon: 'fas fa-bolt',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'gpt-4-turbo',
    label: 'GPT-4 Turbo',
    provider: 'openai',
    providerLabel: 'OpenAI',
    type: 'cloud',
    description: 'Older GPT-4 Turbo route kept for compatibility.',
    color: '#059669',
    icon: 'fas fa-microchip',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'o1-mini',
    label: 'o1 Mini',
    provider: 'openai',
    providerLabel: 'OpenAI',
    type: 'cloud',
    description: 'OpenAI reasoning-focused model.',
    color: '#0f766e',
    icon: 'fas fa-brain',
    requiresKey: true,
    capabilities: ['reasoning', 'planning'],
  },
  {
    id: 'o1-preview',
    label: 'o1 Preview',
    provider: 'openai',
    providerLabel: 'OpenAI',
    type: 'cloud',
    description: 'Preview OpenAI reasoning model.',
    color: '#115e59',
    icon: 'fas fa-brain',
    requiresKey: true,
    capabilities: ['reasoning', 'planning'],
  },
  {
    id: 'claude-3-5-sonnet-latest',
    label: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    type: 'cloud',
    description: 'Strong Anthropic model for coding, planning, and edits.',
    color: '#d97706',
    icon: 'fas fa-feather',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'claude-3-5-haiku-latest',
    label: 'Claude 3.5 Haiku',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    type: 'cloud',
    description: 'Fast Anthropic model for lighter coding tasks.',
    color: '#f59e0b',
    icon: 'fas fa-feather-pointed',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'claude-3-opus-latest',
    label: 'Claude 3 Opus',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    type: 'cloud',
    description: 'Largest Anthropic model available in this app.',
    color: '#b45309',
    icon: 'fas fa-feather-alt',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'claude-3-sonnet',
    label: 'Claude 3 Sonnet',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    type: 'cloud',
    description: 'Legacy Anthropic Sonnet route.',
    color: '#92400e',
    icon: 'fas fa-feather',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'claude-3-haiku',
    label: 'Claude 3 Haiku',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    type: 'cloud',
    description: 'Legacy Anthropic Haiku route.',
    color: '#78350f',
    icon: 'fas fa-feather-pointed',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'deepseek-chat',
    label: 'DeepSeek Chat',
    provider: 'deepseek',
    providerLabel: 'DeepSeek',
    type: 'cloud',
    description: 'General DeepSeek chat model.',
    color: '#2563eb',
    icon: 'fas fa-comment-dots',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'deepseek-coder',
    label: 'DeepSeek Coder',
    provider: 'deepseek',
    providerLabel: 'DeepSeek',
    type: 'cloud',
    description: 'DeepSeek native coding model.',
    color: '#1d4ed8',
    icon: 'fas fa-code',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'deepseek-reasoner',
    label: 'DeepSeek Reasoner',
    provider: 'deepseek',
    providerLabel: 'DeepSeek',
    type: 'cloud',
    description: 'DeepSeek reasoning-focused model for complex prompts.',
    color: '#1e40af',
    icon: 'fas fa-brain',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'llama3.2',
    label: 'Llama 3.2',
    provider: 'ollama',
    providerLabel: 'Ollama',
    type: 'local',
    description: 'Strong local general-purpose model.',
    color: '#0668E1',
    icon: 'fas fa-fire',
    requiresKey: false,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'mistral',
    label: 'Mistral 7B',
    provider: 'ollama',
    providerLabel: 'Ollama',
    type: 'local',
    description: 'Fast local instruction model.',
    color: '#FF7000',
    icon: 'fas fa-wind',
    requiresKey: false,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'codellama',
    label: 'CodeLlama',
    provider: 'ollama',
    providerLabel: 'Ollama',
    type: 'local',
    description: 'Local code-specialized model.',
    color: '#00A651',
    icon: 'fas fa-code',
    requiresKey: false,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'phi3',
    label: 'Phi-3 Mini',
    provider: 'ollama',
    providerLabel: 'Ollama',
    type: 'local',
    description: 'Compact local model with quick responses.',
    color: '#00BCF2',
    icon: 'fab fa-microsoft',
    requiresKey: false,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'gemma2',
    label: 'Gemma 2',
    provider: 'ollama',
    providerLabel: 'Ollama',
    type: 'local',
    description: 'Google open-weight local model.',
    color: '#34A853',
    icon: 'fas fa-gem',
    requiresKey: false,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'starcoder2',
    label: 'StarCoder2',
    provider: 'ollama',
    providerLabel: 'Ollama',
    type: 'local',
    description: 'Code-focused local model trained on many languages.',
    color: '#FFD700',
    icon: 'fas fa-star',
    requiresKey: false,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'qwen2.5-coder',
    label: 'Qwen2.5 Coder',
    provider: 'ollama',
    providerLabel: 'Ollama',
    type: 'local',
    description: 'Strong local coding model for implementation-heavy prompts.',
    color: '#FF6A00',
    icon: 'fas fa-dragon',
    requiresKey: false,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'deepseek-coder-v2',
    label: 'DeepSeek Coder V2',
    provider: 'ollama',
    providerLabel: 'Ollama',
    type: 'local',
    description: 'High-performance local coding model.',
    color: '#00C4FF',
    icon: 'fas fa-microchip',
    requiresKey: false,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'pollinations-gpt-4o',
    label: 'Pollinations GPT-4o',
    provider: 'pollinations',
    providerLabel: 'Pollinations (Free)',
    type: 'cloud',
    description: 'Free, unauthenticated access to GPT-4o via Pollinations AI.',
    color: '#ec4899',
    icon: 'fas fa-seedling',
    requiresKey: false,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'pollinations-claude',
    label: 'Pollinations Claude',
    provider: 'pollinations',
    providerLabel: 'Pollinations (Free)',
    type: 'cloud',
    description: 'Free, unauthenticated access to Claude via Pollinations AI.',
    color: '#d946ef',
    icon: 'fas fa-seedling',
    requiresKey: false,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'groq-llama-3-8b',
    label: 'Llama 3 8B (Groq)',
    provider: 'groq',
    providerLabel: 'Groq (Fast)',
    type: 'cloud',
    description: 'Ultra-fast Llama 3 8B on Groq Cloud.',
    color: '#f59e0b',
    icon: 'fas fa-bolt',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
  {
    id: 'groq-llama-3-70b',
    label: 'Llama 3 70B (Groq)',
    provider: 'groq',
    providerLabel: 'Groq (Fast)',
    type: 'cloud',
    description: 'Powerful Llama 3 70B on Groq Cloud.',
    color: '#d97706',
    icon: 'fas fa-brain',
    requiresKey: true,
    capabilities: ['reasoning', 'code', 'planning'],
  },
  {
    id: 'groq-mixtral-8x7b',
    label: 'Mixtral 8x7B (Groq)',
    provider: 'groq',
    providerLabel: 'Groq (Fast)',
    type: 'cloud',
    description: 'Mixtral 8x7B MoE on Groq Cloud.',
    color: '#4ade80',
    icon: 'fas fa-wind',
    requiresKey: true,
    capabilities: ['code', 'planning'],
  },
];

const MODEL_LOOKUP = new Map(MODEL_CATALOG.map((model) => [model.id, model]));

const OLLAMA_MODELS = new Set(MODEL_CATALOG.filter((model) => model.provider === 'ollama').map((model) => model.id));
const HUGGING_FACE_MODELS = new Set(MODEL_CATALOG.filter((model) => model.provider === 'huggingface').map((model) => model.id));
const OPENAI_MODELS = new Set(MODEL_CATALOG.filter((model) => model.provider === 'openai').map((model) => model.id));
const ANTHROPIC_MODELS = new Set(MODEL_CATALOG.filter((model) => model.provider === 'anthropic').map((model) => model.id));
const DEEPSEEK_MODELS = new Set(MODEL_CATALOG.filter((model) => model.provider === 'deepseek').map((model) => model.id));
const GEMINI_MODELS = new Set(MODEL_CATALOG.filter((model) => model.provider === 'gemini').map((model) => model.id));
const POLLINATIONS_MODELS = new Set(MODEL_CATALOG.filter((model) => model.provider === 'pollinations').map((model) => model.id));
const GROQ_MODELS = new Set(MODEL_CATALOG.filter((model) => model.provider === 'groq').map((model) => model.id));

function getModelMeta(modelId) {
  return MODEL_LOOKUP.get(modelId) || MODEL_LOOKUP.get('auto');
}

function getModelsByType(type) {
  return MODEL_CATALOG.filter((model) => model.type === type);
}

function getModelsByProvider(providerId) {
  return MODEL_CATALOG.filter((model) => model.provider === providerId);
}

function listProviderIds() {
  return Object.keys(PROVIDERS).filter((id) => id !== 'auto' && id !== 'ollama');
}

function resolveGeminiModel(modelId) {
  const m = (modelId || '').toLowerCase().trim();
  switch (m) {
    case 'gemini-3-flash-preview': return 'gemini-3-flash-preview';
    case 'gemma-3-27b-it': return 'gemma-3-27b-it';
    case 'gemma-3-4b-it': return 'gemma-3-4b-it';
    case 'gemini-2.0-flash-exp': return 'gemini-2.0-flash-exp';
    case 'gemini-2.0-flash': return 'gemini-2.0-flash';
    case 'gemini-1.5-pro':
    case 'gemini-pro': return 'gemini-pro-latest';
    case 'gemini-1.5-flash':
    case 'gemini-flash':
    case 'gemini':
    default: return 'gemini-flash-latest';
  }
}

function resolveHuggingFaceModel(modelId) {
  switch ((modelId || '').toLowerCase().trim()) {
    case 'hf-deepseek': return 'deepseek-ai/DeepSeek-R1';
    case 'hf-llama3': return 'meta-llama/Meta-Llama-3-8B-Instruct';
    case 'hf-qwen2.5': return 'Qwen/Qwen2.5-Coder-32B-Instruct';
    case 'hf-mistral': return 'mistralai/Mistral-7B-Instruct-v0.3';
    default: return 'deepseek-ai/DeepSeek-R1';
  }
}

function resolveOpenAIModel(modelId) {
  const m = (modelId || '').toLowerCase().trim();
  if (m === 'openai' || m === 'gpt-4') return 'gpt-4o';
  return m;
}

function resolveAnthropicModel(modelId) {
  const m = (modelId || '').toLowerCase().trim();
  if (m === 'anthropic' || m === 'claude') return 'claude-3-5-sonnet-latest';
  return m;
}

function resolveDeepSeekModel(modelId) {
  const m = (modelId || '').toLowerCase().trim();
  if (m === 'deepseek') return 'deepseek-chat';
  if (m === 'deepseek-coder') return 'deepseek-coder';
  if (m === 'deepseek-reasoner') return 'deepseek-reasoner';
  return m;
}

function resolvePollinationsModel(modelId) {
  const m = (modelId || '').toLowerCase().trim();
  if (m.includes('claude')) return 'claude';
  if (m.includes('mistral')) return 'mistral';
  if (m.includes('llama')) return 'llama';
  if (m.includes('qwen')) return 'qwen';
  return 'openai'; 
}

function resolveGroqModel(modelId) {
  const m = (modelId || '').toLowerCase().trim();
  if (m.includes('llama-3-70b')) return 'llama3-70b-8192';
  if (m.includes('llama-3-8b')) return 'llama3-8b-8192';
  if (m.includes('mixtral')) return 'mixtral-8x7b-32768';
  return 'llama3-70b-8192';
}

module.exports = {
  PROVIDERS,
  MODEL_CATALOG,
  MODEL_LOOKUP,
  OLLAMA_MODELS,
  HUGGING_FACE_MODELS,
  OPENAI_MODELS,
  ANTHROPIC_MODELS,
  DEEPSEEK_MODELS,
  GEMINI_MODELS,
  POLLINATIONS_MODELS,
  GROQ_MODELS,
  getModelMeta,
  getModelsByType,
  getModelsByProvider,
  listProviderIds,
  resolveGeminiModel,
  resolveHuggingFaceModel,
  resolveOpenAIModel,
  resolveAnthropicModel,
  resolveDeepSeekModel,
  resolvePollinationsModel,
  resolveGroqModel,
};
