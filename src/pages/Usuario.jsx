import { useState } from "react";
import { Container, Row, Col, Form, Button, Alert } from "react-bootstrap";
import { supabase } from "../utils/supabaseClient";
import CarouselHotel from "../components/CarouselHotel";
import InfoExtraHotel from "../components/InfoExtraHotel";
import {
  sanitizeName,
  sanitizeMessage,
  isValidName,
  isValidEmail,
} from "../utils/validation";

function Usuario() {
  const [formData, setFormData] = useState({
    nombre: "",
    email: "",
    mensaje: "",
  });
  const [mensajeConfirmacion, setMensajeConfirmacion] = useState("");
  const [mensajeError, setMensajeError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    const sanitizers = {
      nombre: sanitizeName,
      email: (val) => val.trim(),
      mensaje: sanitizeMessage,
    };
    const sanitizer = sanitizers[name] || ((val) => val);
    setFormData((prev) => ({ ...prev, [name]: sanitizer(value) }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMensajeConfirmacion("");
    setMensajeError("");

    const nombre = formData.nombre.trim();
    const email = formData.email.trim();
    const mensaje = formData.mensaje.trim();

    if (!nombre || !email || !mensaje) {
      setMensajeError("Por favor completá todos los campos.");
      return;
    }
    if (!isValidName(nombre)) {
      setMensajeError("Ingresá un nombre válido.");
      return;
    }
    if (!isValidEmail(email)) {
      setMensajeError("Ingresá un correo válido.");
      return;
    }

    try {
      const { error } = await supabase
        .from('consultas')
        .insert([{ nombre, email, mensaje, respondido: false }]);

      if (error) throw error;

      setFormData({ nombre: "", email: "", mensaje: "" });
      setMensajeConfirmacion("¡Gracias! Tu consulta ha sido recibida por nuestro equipo.");
      
    } catch (error) {
      setMensajeError("Error al enviar. Por favor, intentalo más tarde.");
    }
  };

  return (
    <div style={{ backgroundColor: "#FDFCFB", color: "#2C3E50" }}>
      {/* Carrusel (asegurarse de que las fotos sean de alta calidad) */}
      <CarouselHotel />

      {/* Hero Section Elegante */}
      <Container className="py-5 mt-5">
        <div className="text-center py-5">
          <h2 className="display-4 fw-light" style={{ fontFamily: "'Playfair Display', serif" }}>
            Un Refugio de <span style={{ color: "#C5A059" }}>Serenidad</span>
          </h2>
          <div style={{ width: '40px', height: '1px', backgroundColor: '#C5A059', margin: '20px auto' }}></div>
          <p className="mx-auto text-muted" style={{ maxWidth: "600px", fontSize: "1.1rem", fontStyle: "italic" }}>
            Ubicado en el corazón de Salta, Paradise Hotel combina la arquitectura colonial con el lujo contemporáneo.
          </p>
        </div>
      </Container>

      {/* Componente de Info Extra (Asegurate de que sea minimalista) */}
      <InfoExtraHotel />

     {/* Sección de Contacto con Estilo "Delicado" */}
      <Container className="py-5 mb-5" id="contacto">
        <Row className="justify-content-center">
          <Col md={10} lg={8}>
            <div className="bg-white p-5 shadow-sm" style={{ border: "1px solid rgba(197, 160, 89, 0.2)" }}>
              <Row>
                {/* Lado Izquierdo: Datos de contacto con color corregido */}
                <Col md={5} className="mb-4 mb-md-0 d-flex flex-column justify-content-center border-end pe-md-5">
                  <h3 className="fw-light mb-4" style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50" }}>Contacto</h3>
                  
                  <p className="small text-muted text-uppercase mb-2" style={{ letterSpacing: "1px", fontWeight: "600" }}>Ubicación</p>
                  <p className="mb-4" style={{ color: "#2C3E50" }}>Calle Balcarce, Salta, Argentina</p>
                  
                  <p className="small text-muted text-uppercase mb-2" style={{ letterSpacing: "1px", fontWeight: "600" }}>Consultas</p>
                  <p style={{ color: "#2C3E50", lineHeight: "1.8" }}>
                    reservas@paradisehotel.com<br/>
                    +54 387 603 6672
                  </p>
                </Col>

                <Col md={7} className="ps-md-5">
                  {mensajeConfirmacion && <Alert variant="success" className="rounded-0 small border-0 bg-success bg-opacity-10">{mensajeConfirmacion}</Alert>}
                  {mensajeError && <Alert variant="danger" className="rounded-0 small border-0 bg-danger bg-opacity-10">{mensajeError}</Alert>}
                  
                  <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-4">
                      <Form.Label className="small text-muted text-uppercase">Nombre</Form.Label>
                      <Form.Control
                        type="text"
                        name="nombre"
                        value={formData.nombre}
                        onChange={handleChange}
                        className="rounded-0 border-0 border-bottom px-0 bg-transparent shadow-none"
                        placeholder="Escribí tu nombre..."
                        style={{ borderColor: "#dee2e6", color: "#2C3E50" }}
                        required
                      />
                    </Form.Group>

                    <Form.Group className="mb-4">
                      <Form.Label className="small text-muted text-uppercase">Email</Form.Label>
                      <Form.Control
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="rounded-0 border-0 border-bottom px-0 bg-transparent shadow-none"
                        placeholder="ejemplo@correo.com"
                        style={{ borderColor: "#dee2e6", color: "#2C3E50" }}
                        required
                      />
                    </Form.Group>

                    <Form.Group className="mb-4">
                      <Form.Label className="small text-muted text-uppercase">Mensaje</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={3}
                        name="mensaje"
                        value={formData.mensaje}
                        onChange={handleChange}
                        className="rounded-0 border-0 border-bottom px-0 bg-transparent shadow-none"
                        placeholder="¿En qué podemos ayudarte?"
                        style={{ borderColor: "#dee2e6", resize: "none", color: "#2C3E50" }}
                        required
                      />
                    </Form.Group>

                    <Button 
                      type="submit" 
                      className="w-100 mt-3"
                      style={{ 
                        backgroundColor: "#C5A059", 
                        border: "none", 
                        borderRadius: "0", 
                        padding: "12px", 
                        letterSpacing: "2px",
                        fontSize: "0.8rem",
                        fontWeight: "600"
                      }}
                    >
                      ENVIAR MENSAJE
                    </Button>
                  </Form>
                </Col>
              </Row>
            </div>
          </Col>
        </Row>
      </Container>


      <style>{`
        input:focus, textarea:focus {
          border-bottom: 1px solid #C5A059 !important;
        }
        .form-control::placeholder {
          font-size: 0.85rem;
          color: #adb5bd;
          font-style: italic;
        }
      `}</style>
    </div>
  );
}

export default Usuario;
