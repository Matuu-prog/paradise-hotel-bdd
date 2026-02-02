import { useEffect, useState } from "react";
import { Card, Row, Col, Spinner } from "react-bootstrap";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { WiDaySunny, WiCloudy, WiRain } from "react-icons/wi";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Ícono del marcador del mapa
const iconHotel = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/3179/3179068.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

export default function InfoExtraHotel() {
  const [clima, setClima] = useState(null);
  const [cambio, setCambio] = useState(null);
  const [errorClima, setErrorClima] = useState(false);
  const [errorCambio, setErrorCambio] = useState(false);

  // Coordenadas ficticias del hotel (Salta Capital)
  const ubicacion = { lat: -24.782932, lon: -65.412155 };

  // 🌤️ Obtener clima desde Open-Meteo
  useEffect(() => {
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${ubicacion.lat}&longitude=${ubicacion.lon}&current_weather=true`
    )
      .then((res) => res.json())
      .then((data) => {
        const climaActual = data.current_weather;
        if (!climaActual) throw new Error("No hay datos de clima");
        setClima({
          temp: Math.round(climaActual.temperature),
          desc: "Clima actual",
        });
      })
      .catch(() => setErrorClima(true));
  }, []);

  // 💱 Obtener cotización ARS → USD desde Open ER API
  useEffect(() => {
    fetch("https://open.er-api.com/v6/latest/ARS")
      .then((res) => res.json())
      .then((data) => {
        if (!data?.rates?.USD) throw new Error("No hay datos de cambio");
        setCambio(data.rates.USD);
      })
      .catch(() => setErrorCambio(true));
  }, []);

  // Selección de ícono climático dinámico
  const iconoClima = clima
    ? clima.temp > 25
      ? <WiDaySunny color="#ffb703" size={64} />
      : clima.temp > 15
      ? <WiCloudy color="#8ecae6" size={64} />
      : <WiRain color="#219ebc" size={64} />
    : null;

  return (
    <div className="my-5">
     <h3 className="info-extra-heading text-center mb-4 fw-semibold">
        Datos Locales <br />
      </h3>

     <Row className="justify-content-center g-4">
  {/* Clima Card */}
  <Col md={4}>
    <Card 
      className="h-100 border-0 text-center p-4 shadow-sm" 
      style={{ 
        backgroundColor: "#FFFFFF", // Fondo sólido blanco para tapar lo de atrás
        borderTop: "4px solid #C5A059", // Línea dorada superior
        borderRadius: "8px" 
      }}
    >
      <span className="text-muted small text-uppercase mb-3 d-block" style={{ letterSpacing: "1px", fontWeight: "600" }}>
        Clima Local
      </span>
      {errorClima ? (
        <p className="small text-muted">Datos no disponibles</p>
      ) : !clima ? (
        <div className="py-4"><Spinner size="sm" variant="dark" /></div>
      ) : (
        <>
          <div className="mb-3">{iconoClima}</div>
          <h2 className="fw-light mb-0" style={{ fontSize: "2.8rem", color: "#2C3E50" }}>{clima.temp}°C</h2>
          <p className="text-muted small mt-2 text-uppercase" style={{ letterSpacing: "1px" }}>Salta, Argentina</p>
        </>
      )}
    </Card>
  </Col>

  {/* Divisa Card */}
  <Col md={4}>
    <Card 
      className="h-100 border-0 text-center p-4 shadow-sm" 
      style={{ 
        backgroundColor: "#FFFFFF", // Fondo sólido blanco
        borderTop: "4px solid #C5A059", 
        borderRadius: "8px"
      }}
    >
      <span className="text-muted small text-uppercase mb-3 d-block" style={{ letterSpacing: "1px", fontWeight: "600" }}>
        Tipo de Cambio
      </span>
      {errorCambio ? (
        <p className="small text-muted">Datos no disponibles</p>
      ) : !cambio ? (
        <div className="py-4"><Spinner size="sm" variant="dark" /></div>
      ) : (
        <>
          <div className="mb-3">
            <span style={{ fontSize: "2.5rem", color: "#C5A059", fontWeight: "300" }}>$</span>
          </div>
          <h2 className="fw-light mb-0" style={{ fontSize: "1.8rem", color: "#2C3E50" }}>
            1 USD ≈ <span className="fw-bold">{(1 / cambio).toFixed(0)}</span> ARS
          </h2>
          <p className="text-muted small mt-2 text-uppercase" style={{ letterSpacing: "1px" }}>Referencia Actual</p>
        </>
      )}
    </Card>
  </Col>
</Row>

    </div>
  );
}