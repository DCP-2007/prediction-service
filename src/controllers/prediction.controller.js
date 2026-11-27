'use strict';

const predictionService = require("../services/prediction.service");

function getHealth(req, res) {
  res.status(200).json({
    status: "ok",
    service: "prediction-service"
  });
}

function getReady(req, res) {
  const modelVersion = predictionService.getModelVersion();

  if (!predictionService.isReady()) {
    return res.status(503).json({
      ready: false,
      modelVersion,
      message: "Model is not ready"
    });
  }

  res.status(200).json({
    ready: true,
    modelVersion
  });
}

function getFeatures(req, res) {
  res.status(200).json({
    features: predictionService.getFeatures()
  });
}

async function predict(req, res) {
  try {
    const body = req.body || {};
    const features = body.features;
    const meta = body.meta || {};

    const { prediction, latencyMs } = await predictionService.predict(features);

    const registroGuardado = await predictionService.guardarPrediccion({
      dataId: meta.dataId || null,
      features: features,
      prediction: prediction,
      featureCount: meta.featureCount || features.length,
      source: meta.source || "unknown",
      latencyMs: latencyMs
    });

    res.status(201).json({
      predictionId: registroGuardado._id,
      prediction: prediction,
      timestamp: registroGuardado.timestamp.toISOString(),
      latencyMs: latencyMs
    });
  } catch (error) {
    console.error(error);

    const status = error.status || 500;
    let message = "Error al ejecutar la predicción";

    if (status === 400 || status === 503) {
      message = error.message;
    }

    res.status(status).json({ error: message });
  }
}

module.exports = {
  getHealth,
  getReady,
  getFeatures,
  predict
};