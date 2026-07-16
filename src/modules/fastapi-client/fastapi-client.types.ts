export interface ModelMetadataResponse {
  model_key: string;
  model_name: string;
  algorithm: string;
  version: string;
  feature_order: string[];
  threshold: number;
  positive_class: number | string;
  no_purchase_recency_value: number;
  loaded_at?: string;
}

export interface PredictionFeatures {
  days_since_last_activity: number;
  days_since_last_purchase: number;
  never_purchased: boolean;
  views_last_30_days: number;
  carts_last_30_days: number;
  previous_purchases: number;
  sessions_last_30_days: number;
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
