'use strict';

const ort = require("onnxruntime-node");
const path = require("path");
const fs = require("fs");
const Prediction = require("../models/prediction.model");

const MODEL_VERSION = "v1.0";

const modelPath = path.join(__dirname, "../../modelo/modelo.onnx");
const normPath = path.join(__dirname, "../../modelo/normalizacion.json");

const norm = JSON.parse(fs.readFileSync(normPath, "utf8"));

let session = null;

async function initModel() {
  session = await ort.InferenceSession.create(modelPath);
  console.log("Modelo ONNX cargado correctamente");
  console.log("Entrada:", session.inputNames);
  console.log("Salida:", session.outputNames);
}

function isReady() {
  return session !== null;
}

function getModelVersion() {
  return MODEL_VERSION;
}

function getFeatures() {
  return norm.features;
}

async function predict(features) {
  if (!isReady()) {
    const error = new Error("Model is not ready");
    error.status = 503;
    throw error;
  }

  // Validar que features sea un array de 7 números finitos
  if (!Array.isArray(features) || features.length !== norm.mean.length) {
    const error = new Error(`Se esperan ${norm.mean.length} valores numéricos`);
    error.status = 400;
    throw error;
  }

  for (let i = 0; i < features.length; i++) {
    if (typeof features[i] !== "number" || !Number.isFinite(features[i])) {
      const error = new Error(`Valor inválido en la posición ${i}: todos los elementos deben ser numéricos`);
      error.status = 400;
      throw error;
    }
  }

  const inicio = performance.now();

  // Normalizar con los mismos parámetros del entrenamiento: (x - mean) / scale
  const datosNormalizados = [];
  for (let i = 0; i < features.length; i++) {
    datosNormalizados.push((features[i] - norm.mean[i]) / norm.scale[i]);
  }

  const tensor = new ort.Tensor(
    "float32",
    Float32Array.from(datosNormalizados),
    [1, datosNormalizados.length]
  );

  const resultado = await session.run({
    [session.inputNames[0]]: tensor
  });

  const latencyMs = Number((performance.now() - inicio).toFixed(2));
  const prediction = Number(resultado[session.outputNames[0]].data[0]);

  return {
    prediction,
    latencyMs
  };
}

async function guardarPrediccion(datos) {
  const nuevaPrediccion = new Prediction(datos);
  return await nuevaPrediccion.save();
}

module.exports = {
  initModel,
  isReady,
  getModelVersion,
  getFeatures,
  predict,
  guardarPrediccion
};