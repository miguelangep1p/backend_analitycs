export interface ModelMetadataResponse {
  model_key: string;
  model_name: string;
  algorithm: string;
  version: string;
  feature_order: string[];
  threshold: number;
  positive_class: number | string;
  no_purchase_recency_value: number;
  no_cart_recency_value: number;
  loaded_at?: string;
}

export interface PredictionFeatures {
  dias_ultima_actividad: number;
  dias_ultima_compra: number;
  nunca_compro: boolean;
  visualizaciones_30d: number;
  carritos_30d: number;
  compras_anteriores: number;
  sesiones_30d: number;
  dias_ultimo_carrito: number;
  tasa_conversion_historica: number;
}

export interface FastApiPredictionResponse {
  model_key: string;
  model_name: string;
  algorithm: string;
  model_version: string;
  probability: number;
  threshold: number;
  predicted_class: number;
  positive_class: number | string;
}
