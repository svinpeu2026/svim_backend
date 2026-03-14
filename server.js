const express = require("express");
const cors = require("cors");
const { neon } = require("@neondatabase/serverless");

const app = express();

app.use(cors());
app.use(express.json());

/*
==============================
BASE OPERADORES
==============================
*/

const sqlOperadores = neon(
"postgresql://neondb_owner:npg_U6uABlItap9s@ep-calm-bread-ado7lp8t-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
);

/*
==============================
BASE SVIM REPORTES
==============================
*/

const sqlSVIM = neon(
"postgresql://neondb_owner:npg_Dhx3Cw6YvjqH@ep-rough-bread-a4fglhyd-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
);

/*
==============================
RUTA PRINCIPAL
==============================
*/

app.get("/", (req, res) => {
  res.send("🚀 SVIM Backend funcionando correctamente");
});

/*
==============================
CONSULTAR IMEI
==============================
*/

app.get("/api/equipos/:imei", async (req, res) => {

  try {

    const { imei } = req.params;

    /*
    BUSCAR DATOS DEL EQUIPO
    */

    const equipo = await sqlOperadores`

      SELECT *
      FROM equipos_operadores
      WHERE imei1 = ${imei}

    `;

    /*
    BUSCAR ALERTAS SVIM
    */

    const alertas = await sqlSVIM`

      SELECT *
      FROM SVIM_reporte
      WHERE IMEI_1 = ${imei}

    `;

    res.json({

      ok: true,
      imei: imei,

      datos_equipo: equipo[0] || null,

      alertas_svim: alertas

    });

  } catch (error) {

    console.error("ERROR CONSULTA:", error);

    res.status(500).json({
      ok: false,
      error: error.message
    });

  }

});

/*
==============================
EQUIPO RANDOM
==============================
*/

app.get("/api/equipos-random", async (req, res) => {

  try {

    const result = await sqlOperadores`

      SELECT *
      FROM equipos_operadores
      ORDER BY random()
      LIMIT 1

    `;

    res.json({

      ok: true,
      data: result[0]

    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      ok: false,
      error: error.message
    });

  }

});

/*
==============================
REPORTAR EQUIPO SVIM
==============================
*/

app.post("/api/reportar", async (req, res) => {

  try {

    const { imei, motivo, geolocalizacion } = req.body;

    /*
    BUSCAR EQUIPO EN OPERADORES
    */

    const equipo = await sqlOperadores`

      SELECT *
      FROM equipos_operadores
      WHERE imei1 = ${imei}

    `;

    if (equipo.length === 0) {

      return res.status(404).json({
        ok:false,
        mensaje:"IMEI no encontrado en base OPERADORES"
      });

    }

    const e = equipo[0];

    /*
    CREAR ALERTA
    */

    await sqlSVIM`

      INSERT INTO SVIM_reporte
      (
        MOTIVO,
        GEOLOCALIZACION,
        HORA,
        IMEI_1,
        IMEI_2,
        MARCA,
        MODELO,
        SISTEMA,
        NUMERO_SERIAL
      )

      VALUES
      (
        ${motivo},
        ${geolocalizacion},
        NOW(),
        ${e.imei1},
        ${e.imei2},
        ${e.marca},
        ${e.modelo},
        ${e.sistema},
        ${e.serial}
      )

    `;

    res.json({
      ok:true,
      mensaje:"Reporte SVIM generado correctamente"
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      ok:false,
      error:error.message
    });

  }

});

/*
==============================
SERVER
==============================
*/

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`SVIM backend en http://localhost:${PORT}`);
});