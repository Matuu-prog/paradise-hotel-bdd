import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Container, Card, Form, Button, Row, Col, Alert, Spinner } from "react-bootstrap";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import NavbarUsuario from "../components/NavBarUsuario";
import { getHabitaciones } from "../utils/db";

const toYMD = (d) => {
  if (!d) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export default function Reservar() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const query = new URLSearchParams(search);
  const preselectedId = query.get("roomId");
  const preStart = query.get("start");
  const preEnd = query.get("end");

  const [habitaciones, setHabitaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roomId, setRoomId] = useState(preselectedId || "");
  const [startDate, setStartDate] = useState(preStart ? new Date(preStart) : null);
  const [endDate, setEndDate] = useState(preEnd ? new Date(preEnd) : null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [cliente, setCliente] = useState({
    nombre: "",
    email: "",
    telefono: "",
    documento: "",
  });

  // Estados para el Pago (Agregados para las máscaras que pediste)
  const [pago, setPago] = useState({
    tarjeta: "",
    vencimiento: "",
    cvc: ""
  });

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      const disponibles = await getHabitaciones();
      setHabitaciones(disponibles);
      setLoading(false);
    };
    cargar();
  }, []);

  const selectedRoom = useMemo(
    () => habitaciones.find((h) => String(h.id) === String(roomId)),
    [habitaciones, roomId]
  );

  // --- FUNCIONES DE VALIDACIÓN Y MÁSCARAS ---

  const handleNombreChange = (val) => {
    // Bloquea números y caracteres especiales, solo letras y espacios
    const sanitized = val.replace(/[^a-zA-Z\s]/g, "");
    setCliente({ ...cliente, nombre: sanitized });
  };

  const handleDniChange = (val) => {
    // Solo números y máximo 10 dígitos
    const sanitized = val.replace(/\D/g, "").slice(0, 10);
    setCliente({ ...cliente, documento: sanitized });
  };

  const handleTarjetaChange = (val) => {
    // Solo números, max 16, espaciado cada 4
    let v = val.replace(/\D/g, "").slice(0, 16);
    const parts = v.match(/.{1,4}/g);
    setPago({ ...pago, tarjeta: parts ? parts.join(" ") : v });
  };

  const handleVencimientoChange = (val) => {
    // MM/AA automático
    let v = val.replace(/\D/g, "").slice(0, 4);
    if (v.length >= 3) {
      v = v.slice(0, 2) + "/" + v.slice(2);
    }
    setPago({ ...pago, vencimiento: v });
  };

  const handleCvcChange = (val) => {
    // Solo números, max 4
    const v = val.replace(/\D/g, "").slice(0, 4);
    setPago({ ...pago, cvc: v });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!roomId || !startDate || !endDate) {
      setMsg({ type: "danger", text: "Seleccioná habitación y fechas." });
      return;
    }

    navigate("/reserva/info", {
      state: {
        roomId: String(roomId),
        start: toYMD(startDate),
        end: toYMD(endDate),
        cliente,
        pago // Enviamos también los datos de pago validados
      },
    });
  };

  if (loading) {
    return (
      <div className="text-center mt-5">
        <Spinner animation="border" variant="primary" />
        <p>Sincronizando disponibilidad...</p>
      </div>
    );
  }

  return (
    <>
      <NavbarUsuario />
      <Container className="my-5">
        <Card className="shadow-sm border-0">
          <Card.Body className="p-4">
            <h3 style={{ fontFamily: "'Playfair Display', serif" }} className="mb-4">Completar reserva</h3>

            {msg.text && <Alert variant={msg.type}>{msg.text}</Alert>}

            <Form onSubmit={handleSubmit}>
              <Row className="g-4">
                <Col md={5}>
                  <Form.Label className="fw-bold">Habitación</Form.Label>
                  <Form.Select value={roomId} onChange={(e) => setRoomId(e.target.value)} required className="shadow-none">
                    <option value="">Seleccioná una habitación</option>
                    {habitaciones.map((h) => (
                      <option key={h.id} value={h.id} disabled={!h.disponible}>
                        {h.nombre} — ${h.precio}/noche {!h.disponible && "(Ocupada)"}
                      </option>
                    ))}
                  </Form.Select>
                </Col>

                <Col md={7} className="text-center">
                  <Form.Label className="fw-bold d-block">Fechas de estadía</Form.Label>
                  <DatePicker
                    selectsRange
                    startDate={startDate}
                    endDate={endDate}
                    onChange={(dates) => {setStartDate(dates[0]); setEndDate(dates[1]);}}
                    minDate={new Date()}
                    monthsShown={2}
                    dateFormat="dd/MM/yyyy"
                    inline
                    excludeDates={selectedRoom?.reserved_dates?.map(d => new Date(d))}
                  />
                </Col>
              </Row>

              <hr className="my-5" />
              <h5 className="mb-4 text-muted">Datos del Huésped</h5>

              <Row className="g-3">
                <Col md={6}>
                  <Form.Label>Nombre completo (Solo letras)</Form.Label>
                  <Form.Control
                    value={cliente.nombre}
                    onChange={(e) => handleNombreChange(e.target.value)}
                    required
                    placeholder="Ej: Juan Pérez"
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    value={cliente.email}
                    onChange={(e) => setCliente({ ...cliente, email: e.target.value.trim() })}
                    required
                    placeholder="correo@ejemplo.com"
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Teléfono</Form.Label>
                  <Form.Control
                    value={cliente.telefono}
                    onChange={(e) => setCliente({ ...cliente, telefono: e.target.value.replace(/[^\d+]/g, "") })}
                    placeholder="+549..."
                    required
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Documento (Solo números)</Form.Label>
                  <Form.Control
                    value={cliente.documento}
                    onChange={(e) => handleDniChange(e.target.value)}
                    required
                    placeholder="Sin puntos ni espacios"
                  />
                </Col>
              </Row>

              <hr className="my-5" />
              <h5 className="mb-4 text-muted">Información de Pago</h5>

              <Row className="g-3">
                <Col md={6}>
                  <Form.Label>Número de Tarjeta</Form.Label>
                  <Form.Control
                    value={pago.tarjeta}
                    onChange={(e) => handleTarjetaChange(e.target.value)}
                    placeholder="0000 0000 0000 0000"
                    required
                  />
                </Col>
                <Col md={3}>
                  <Form.Label>Vencimiento</Form.Label>
                  <Form.Control
                    value={pago.vencimiento}
                    onChange={(e) => handleVencimientoChange(e.target.value)}
                    placeholder="MM/AA"
                    required
                  />
                </Col>
                <Col md={3}>
                  <Form.Label>CVC</Form.Label>
                  <Form.Control
                    type="password"
                    value={pago.cvc}
                    onChange={(e) => handleCvcChange(e.target.value)}
                    placeholder="123"
                    required
                  />
                </Col>
              </Row>

              <div className="mt-5 d-flex gap-3">
                <Button type="submit" variant="primary" className="px-5 py-2 fw-bold" style={{ backgroundColor: "#2C3E50", border: "none" }}>
                  Confirmar Reserva
                </Button>
                <Button variant="outline-secondary" className="px-5" onClick={() => navigate(-1)}>
                  Cancelar
                </Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </Container>
    </>
  );
}
