import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Container, Card, Form, Button, Spinner, Alert } from "react-bootstrap";
import NavbarUsuario from "../components/NavBarUsuario";
import { getHabitaciones } from "../utils/db";
import {
  sanitizeName,
  sanitizePhone,
  sanitizeNumeric,
  isValidName,
  isValidEmail,
  isValidPhone,
  isValidDocument,
} from "../utils/validation";

export default function DatosCliente() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [habitaciones, setHabitaciones] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!state?.roomId || !state?.startDate || !state?.endDate) {
      navigate("/habitaciones");
    }
  }, [state, navigate]);

  useEffect(() => {
    const cargar = async () => {
      const data = await getHabitaciones();
      setHabitaciones(data);
    };
    cargar();
  }, []);

  const habitacion = useMemo(
    () => habitaciones.find((h) => String(h.id) === String(state?.roomId)),
    [habitaciones, state?.roomId]
  );

  const [form, setForm] = useState({
    nombre: "",
    email: "",
    telefono: "",
    documento: "",
  });

  const onChange = (e) => {
    const { name, value } = e.target;
    const sanitizers = {
      nombre: sanitizeName,
      email: (val) => val.trim(),
      telefono: sanitizePhone,
      documento: sanitizeNumeric,
    };
    const sanitizer = sanitizers[name] || ((val) => val);
    setForm((f) => ({ ...f, [name]: sanitizer(value) }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!isValidName(form.nombre)) return setError("Ingresá tu nombre (solo letras).");
    if (!isValidEmail(form.email)) return setError("Email inválido.");
    if (!isValidPhone(form.telefono)) return setError("Teléfono inválido (solo números).");
    if (!isValidDocument(form.documento)) return setError("Documento inválido.");

    const start = new Date(state.startDate);
    const end = new Date(state.endDate);
    const noches = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
    const precioBase = Number(habitacion?.precio ?? 0);
    const montoEstimado = precioBase * noches;

    // NAVEGACIÓN PURA: Pasamos la posta al Pago
    navigate("/pago", {
      state: { 
        roomId: state.roomId,
        start: state.startDate,
        end: state.endDate,
        total: montoEstimado,
        cliente: {
          nombre: form.nombre,
          email: form.email,
          dni: form.documento,
          telefono: form.telefono
        }
      },
    });
  };

  return (
    <>
      <NavbarUsuario />
      <Container className="mt-5">
        <Card className="shadow-sm">
          <Card.Body>
            <h3 className="mb-3">Datos del cliente</h3>
            {error && <Alert variant="danger">{error}</Alert>}
            <p className="text-muted">
              Reserva: {habitacion?.nombre || `Cargando...`} — del {state?.startDate} al {state?.endDate}
            </p>

            <Form onSubmit={onSubmit}>
              <Form.Group className="mb-3">
                <Form.Label>Nombre completo</Form.Label>
                <Form.Control name="nombre" value={form.nombre} onChange={onChange} required />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Email</Form.Label>
                <Form.Control name="email" type="email" value={form.email} onChange={onChange} required />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Teléfono</Form.Label>
                <Form.Control name="telefono" value={form.telefono} onChange={onChange} placeholder="+549..." required />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Documento</Form.Label>
                <Form.Control name="documento" value={form.documento} onChange={onChange} required />
              </Form.Group>

              <div className="d-flex gap-2">
                <Button type="submit" variant="primary">Confirmar y Continuar</Button>
                <Button variant="secondary" onClick={() => navigate(-1)}>Volver</Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </Container>
    </>
  );
}
