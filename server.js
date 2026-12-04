'use strict';

require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./src/app");
const predictionService = require("./src/services/prediction.service");

const PORT = process.env.PORT || 3002;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/prediction_db";

async function iniciar() {
  await mongoose.connect(MONGO_URI);
  console.log("Conectado a MongoDB correctamente");

  await predictionService.initModel();

  app.listen(PORT, () => {
    console.log(`prediction-service escuchando en http://localhost:${PORT}`);
  });
}

iniciar().catch((error) => {
  console.error("Error al iniciar el servidor:", error);
  process.exit(1);
});