import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Container, Card, Form, Button, Spinner, Row, Col } from "react-bootstrap";
import NavbarUsuario from "../components/NavBarUsuario";
import { supabase } from "../utils/supabaseClient";
import {
  sanitizeName,
  sanitizeCardNumber,
  sanitizeCardExpiry,
  sanitizeCVV,
  isValidName,
  isValidCardNumber,
} from "../utils/validation";

export default function Pago() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state || {}; // Recibe roomId, start, end, total, cliente
  
  const [loading, setLoading] = useState(false);
  const [habitacion, setHabitacion] = useState(null);

  useEffect(() => {
    if (!state.roomId) {
      navigate("/habitaciones");
      return;
    }
    const cargarHab = async () => {
      const { data } = await supabase
        .from('habitaciones')
        .select('*')
        .eq('id', state.roomId)
        .single();
      setHabitacion(data);
    };
    cargarHab();
  }, [state.roomId, navigate]);

  const [form, setForm] = useState({ titular: "", numero: "", vencimiento: "", cvv: "" });

  const onChange = (e) => {
    const { name, value } = e.target;
    const sanitizers = {
      titular: sanitizeName,
      numero: sanitizeCardNumber,
      vencimiento: sanitizeCardExpiry,
      cvv: sanitizeCVV,
    };
    setForm((f) => ({ ...f, [name]: (sanitizers[name] || ((v) => v))(value) }));
  };

  const generarRango = (inicio, fin) => {
    const fechas = [];
    let actual = new Date(inicio);
    const limite = new Date(fin);
    while (actual <= limite) {
      fechas.push(actual.toISOString().split('T')[0]);
      actual.setDate(actual.getDate() + 1);
    }
    return fechas;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!isValidName(form.titular) || !isValidCardNumber(form.numero)) {
      alert("Revisá los datos de la tarjeta.");
      return;
    }
    
    setLoading(true);
    try {
      // 1. INSERTAR RESERVA (Único punto de inserción)
      const { error: errRes } = await supabase
        .from('reservas')
        .insert([{
          habitacion_id: state.roomId,
          nombre_cliente: state.cliente.nombre,
          email_cliente: state.cliente.email,
          dni_cliente: state.cliente.dni,
          telefono_cliente: state.cliente.telefono,
          fecha_inicio: state.start,
          fecha_fin: state.end,
          total: state.total,
          estado_pago: 'pagado'
        }]);

      if (errRes) throw errRes;

      // 2. ACTUALIZAR CALENDARIO (Evita overbooking)
      const fechasNuevas = generarRango(state.start, state.end);
      const fechasExistentes = habitacion?.reserved_dates || [];
      
      await supabase
        .from('habitaciones')
        .update({ 
          reserved_dates: [...fechasExistentes, ...fechasNuevas]
        })
        .eq('id', state.roomId);

      alert("✅ ¡Reserva confirmada con éxito!");
      navigate("/habitaciones");
    } catch (err) {
      alert(JSON.stringify(err));
      alert("Error al procesar el pago final.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <NavbarUsuario />
      <Container className="mt-5">
        <Card className="shadow-sm">
          <Card.Body>
            <h3>Pago Seguro</h3>
            <p className="text-muted">
              {habitacion?.nombre} — del {state?.start} al {state?.end}
            </p>
            <Form onSubmit={onSubmit}>
              <Form.Group className="mb-3">
                <Form.Label>Titular</Form.Label>
                <Form.Control name="titular" value={form.titular} onChange={onChange} required disabled={loading} />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Número de tarjeta</Form.Label>
                <Form.Control name="numero" value={form.numero} onChange={onChange} required disabled={loading} />
              </Form.Group>
              <Row>
                <Col><Form.Group className="mb-3"><Form.Label>Vencimiento</Form.Label><Form.Control name="vencimiento" value={form.vencimiento} onChange={onChange} required disabled={loading} /></Form.Group></Col>
                <Col><Form.Group className="mb-3"><Form.Label>CVV</Form.Label><Form.Control name="cvv" value={form.cvv} onChange={onChange} required disabled={loading} /></Form.Group></Col>
              </Row>
              <Button type="submit" variant="success" disabled={loading}>
                {loading ? <Spinner size="sm" animation="border" /> : `Finalizar Pago $${state?.total?.toLocaleString("es-AR")}`}
              </Button>
            </Form>
          </Card.Body>
        </Card>
      </Container>
    </>
  );
}
