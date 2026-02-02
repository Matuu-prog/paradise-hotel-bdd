import { useEffect, useState } from "react";
import { Container, Row, Col, Card, Button, Modal, Form, Spinner, Badge, Alert } from "react-bootstrap";
import { supabase } from "../utils/supabaseClient";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { addDays, eachDayOfInterval, parseISO } from "date-fns";
import { registerLocale } from  "react-datepicker";
import es from 'date-fns/locale/es';
registerLocale('es', es);

export default function Habitaciones() {
  const [habitaciones, setHabitaciones] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedHab, setSelectedHab] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [paso, setPaso] = useState(1); 
  const [errorFechas, setErrorFechas] = useState("");
  
  const [pagoVisual, setPagoVisual] = useState({ tarjeta: "", vencimiento: "" });

  const getFechasOcupadas = () => {
    if (!selectedHab) return [];
    const fechas = [];
    const reservasHab = reservas.filter(r => r.habitacion_id === selectedHab.id);
    reservasHab.forEach(res => {
      const intervalo = eachDayOfInterval({
        start: addDays(parseISO(res.fecha_inicio), 1),
        end: parseISO(res.fecha_fin)
      });
      fechas.push(...intervalo);
    });
    return fechas;
  };

  const validarVencimiento = (valor) => {
    if (valor.length !== 5) return false;

    const [mes, anioStr] = valor.split("/");
    const mesNum = parseInt(mes, 10);
    const anioNum = parseInt(anioStr, 10);

    const ahora = new Date();
    // Obtenemos los últimos 2 dígitos del año actual (ej: 26)
    const anioActual = parseInt(ahora.getFullYear().toString().slice(-2));
    const mesActual = ahora.getMonth() + 1;

    if (mesNum < 1 || mesNum > 12) return false;
    
    // Si el año es menor al actual, o es el mismo año pero el mes ya pasó
    if (anioNum < anioActual || (anioNum === anioActual && mesNum < mesActual)) {
      return false;
    }
    return true;
  };



  const hoyStr = new Date().toISOString().split('T')[0];
  
  const [reserva, setReserva] = useState({ 
    nombre: "", dni: "", telefono: "", email: "", desde: hoyStr, hasta: "", total: 0 
  });

  const fetchData = async () => {
    setLoading(true);
    const [habs, ress] = await Promise.all([
      supabase.from("habitaciones").select("*").in("estado", ["disponible", "limpieza"]),
      supabase.from("reservas").select("*").neq("estado", "check-out")
    ]);
    setHabitaciones(habs.data || []);
    setReservas(ress.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleNombreChange = (val) => {
    const sanitized = val.replace(/[^a-zA-Z\s]/g, "");
    setReserva({ ...reserva, nombre: sanitized });
  };

  const handleDniChange = (val) => {
    const sanitized = val.replace(/\D/g, "").slice(0, 10);
    setReserva({ ...reserva, dni: sanitized });
  };

  const handleTelefonoChange = (val) => {
    const sanitized = val.replace(/[^0-9+]/g, "").slice(0, 15);
    setReserva({ ...reserva, telefono: sanitized });
  };

  const handleTarjetaChange = (val) => {
    let v = val.replace(/\D/g, "").slice(0, 16);
    const parts = v.match(/.{1,4}/g);
    setPagoVisual({ ...pagoVisual, tarjeta: parts ? parts.join(" ") : v });
  };

  const handleVencimientoChange = (val) => {
    let v = val.replace(/\D/g, "").slice(0, 4);
    if (v.length >= 3) {
      v = v.slice(0, 2) + "/" + v.slice(2);
    }
    setPagoVisual({ ...pagoVisual, vencimiento: v });
  };

  const getRoomDetails = (nombre) => {
    const details = {
      "Deluxe": {
        desc: "Lujo y sofisticación con vistas inigualables al horizonte salteño.",
        amenities: ["🌊 Vista Panorámica", "🍾 Minibar Premium", "🛁 Jacuzzi"],
        img: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?q=80&w=2670&auto=format&fit=crop"
      },
      "Suite": {
        desc: "El equilibrio perfecto entre confort moderno y calidez tradicional.",
        amenities: ["🛌 Cama King", "☕ Cafetera Nespresso", "📶 Wi-Fi 6"],
        img: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=1000&auto=format&fit=crop"
      },
      "Standard": {
        desc: "Ideal para viajeros que buscan funcionalidad sin renunciar al estilo.",
        amenities: ["❄️ Aire Acondicionado", "🚿 Ducha Rain", "📺 Smart TV"],
        img: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?q=80&w=1000&auto=format&fit=crop"
      }
    };

    // --- NUEVA LÓGICA DE MAPEADO ---
    // Si el nombre empieza con 'A', es Deluxe. Con 'B', es Suite. Con 'C', es Standard.
    let categoria = "Standard"; // Por defecto
    
    if (nombre.startsWith("A")) {
      categoria = "Deluxe";
    } else if (nombre.startsWith("B")) {
      categoria = "Suite";
    } else if (nombre.startsWith("C")) {
      categoria = "Standard";
    }

    return details[categoria];
  };


  const calcularTotal = (desde, hasta) => {
    if (!selectedHab || !desde || !hasta) return 0;
    const noches = Math.ceil((new Date(hasta + "T00:00:00") - new Date(desde + "T00:00:00")) / (1000 * 60 * 60 * 24));
    return noches > 0 ? noches * selectedHab.precio : 0;
  };

  const handlePasoDos = (e) => {
    e.preventDefault();
    setPaso(2);
  };

  const confirmarReserva = async (e) => {
    if (e) e.preventDefault();
    
    // Si la fecha no es válida, mostramos error y cortamos acá (sin mover el paso)
    if (!validarVencimiento(pagoVisual.vencimiento)) {
      setErrorFechas("La tarjeta está vencida. Verificá el mes y año.");
      return; 
    }

    setErrorFechas(""); // Si pasa, limpiamos cualquier error previo
    setProcesando(true);
    
    try {
      const { error } = await supabase.from("reservas").insert([{
        habitacion_id: selectedHab.id,
        nombre_cliente: reserva.nombre,
        dni_cliente: reserva.dni,
        telefono_cliente: reserva.telefono,
        email_cliente: reserva.email,
        fecha_inicio: reserva.desde,
        fecha_fin: reserva.hasta,
        total: reserva.total,
        estado_pago: "pagado" 
      }]);
           if (error) throw error;
      
      // 1. Apagamos el spinner de carga
      setProcesando(false);
      
      // 2. Reseteamos el estado del modal (paso y errores) 
      // para que la próxima vez que se abra esté limpio
      setPaso(1);
      setErrorFechas(""); 
      
      // 3. Cerramos el modal y actualizamos los datos de la web
      setShowModal(false);
      fetchData();
      
      alert(`¡Reserva confirmada!`);

    } catch (err) {
      setProcesando(false);
      alert("Error: " + err.message);
    }
  };

  return (
    <div style={{ backgroundColor: "#FDFCFB", minHeight: "100vh", paddingTop: "120px", fontFamily: "'Poppins', sans-serif" }}>
      <Container>
        <div className="text-center mb-5">
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "3rem", color: "#2C3E50" }}>Nuestras <span style={{ color: "#C5A059" }}>Suites</span></h1>
          <div style={{ width: "60px", height: "1px", backgroundColor: "#C5A059", margin: "15px auto" }}></div>
        </div>

        {loading ? (
          <div className="text-center py-5"><Spinner variant="dark" /></div>
        ) : (
          <Row className="g-5">
            {habitaciones.length === 0 ? (
              <Col className="text-center py-5">
                <Alert variant="info" className="bg-white border-0 shadow-sm p-5" style={{ borderRadius: "15px" }}>
                  <h4 style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50" }}>No hay habitaciones disponibles</h4>
                </Alert>
              </Col>
            ) : (
habitaciones.map((hab) => {
                const details = getRoomDetails(hab.nombre);
                const enLimpieza = hab.estado === "limpieza";
                return (
                  <Col key={hab.id} lg={4} md={6}>
                    <Card className="border-0 bg-transparent h-100 room-card text-center" style={{ opacity: enLimpieza ? 0.7 : 1 }}>
                      <div className="overflow-hidden mb-4" style={{ borderRadius: "2px" }}>
                        <Card.Img 
                          variant="top" 
                          src={hab.fotos || details.img} 
                          style={{ height: "350px", objectFit: "cover" }} 
                        />
                      </div>
                      <Card.Body className="px-0">
                        <h4 style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50", fontWeight: "bold" }}>{hab.nombre}</h4>
                        <p className="text-muted small mb-3 italic px-2">{details.desc}</p>
                        <div className="d-flex justify-content-center gap-2 mb-3 flex-wrap">
                          {details.amenities.map(a => (
                            <Badge key={a} bg="none" className="text-muted border fw-light" style={{ fontSize: "0.65rem" }}>
                              {a}
                            </Badge>
                          ))}
                        </div>
                        <p className="fs-5 mb-4" style={{ color: "#C5A059", fontWeight: "600" }}>${hab.precio}</p>
                        <Button 
                          variant="link" 
                          disabled={enLimpieza}
                          className="p-0 text-decoration-none text-uppercase fw-bold"
                          style={{ color: enLimpieza ? "#95A5A6" : "#2C3E50", fontSize: "0.8rem", letterSpacing: "2px" }}
                          onClick={() => { setSelectedHab(hab); setReserva({ ...reserva, total: 0, desde: hoyStr, hasta: "" }); setPaso(1); setShowModal(true); setPagoVisual({tarjeta:"", vencimiento:""}); }}
                        >
                          {enLimpieza ? "En Preparación" : "Reservar Estancia →"}
                        </Button>
                      </Card.Body>
                    </Card>
                  </Col>
                );
              })
            )}
          </Row>
        )}
      </Container>

      <Modal show={showModal} onHide={() => !procesando && setShowModal(false)} centered size="lg">
        <Row className="g-0">
          <Col md={5} className="d-none d-md-block" style={{ backgroundImage: `url(https://images.unsplash.com/photo-1544124499-58912cbddaad?auto=format&fit=crop&w=800&q=80)`, backgroundSize: "cover", backgroundPosition: "center" }} />
          <Col md={7} className="p-5 bg-white">
            {paso === 1 ? (
              <Form onSubmit={handlePasoDos}>
                <h3 className="mb-4 fw-light" style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50" }}>Datos de Reserva</h3>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold text-uppercase" style={{ color: "#2C3E50" }}>Nombre y Apellido</Form.Label>
                  <Form.Control required value={reserva.nombre} onChange={(e) => handleNombreChange(e.target.value)} className="border-0 border-bottom rounded-0 px-0 shadow-none" style={{ color: "#2C3E50" }} />
                </Form.Group>
                <Row>
                  <Col><Form.Group className="mb-3"><Form.Label className="small fw-bold text-uppercase" style={{ color: "#2C3E50" }}>DNI</Form.Label><Form.Control required value={reserva.dni} onChange={(e) => handleDniChange(e.target.value)} className="border-0 border-bottom rounded-0 px-0 shadow-none" style={{ color: "#2C3E50" }} /></Form.Group></Col>
                  <Col><Form.Group className="mb-3"><Form.Label className="small fw-bold text-uppercase" style={{ color: "#2C3E50" }}>Teléfono</Form.Label><Form.Control required value={reserva.telefono} onChange={(e) => handleTelefonoChange(e.target.value)} placeholder="+54 387..." className="border-0 border-bottom rounded-0 px-0 shadow-none" style={{ color: "#2C3E50" }} /></Form.Group></Col>
                </Row>
                <Row className="mb-4">
                  <Col><Form.Label className="small fw-bold text-uppercase d-block" style={{ color: "#2C3E50" }}>Llegada</Form.Label>
                    <DatePicker selected={reserva.desde ? parseISO(reserva.desde) : null} onChange={(date) => setReserva({ ...reserva, desde: date.toISOString().split('T')[0], hasta: "" })} minDate={new Date()} excludeDates={getFechasOcupadas()} locale="es" dateFormat="dd/MM/yyyy" className="border-0 border-bottom rounded-0 px-0 shadow-none form-control bg-transparent" />
                  </Col>
                  <Col><Form.Label className="small fw-bold text-uppercase d-block" style={{ color: "#2C3E50" }}>Salida</Form.Label>
                    <DatePicker selected={reserva.hasta ? parseISO(reserva.hasta) : null} onChange={(date) => { const h = date.toISOString().split('T')[0]; setReserva({ ...reserva, hasta: h, total: calcularTotal(reserva.desde, h) }); }} minDate={reserva.desde ? addDays(parseISO(reserva.desde), 1) : new Date()} excludeDates={getFechasOcupadas()} disabled={!reserva.desde} locale="es" dateFormat="dd/MM/yyyy" className="border-0 border-bottom rounded-0 px-0 shadow-none form-control bg-transparent" />
                  </Col>
                </Row>
                <Button type="submit" disabled={!reserva.total || !reserva.nombre} className="w-100 py-3" style={{ backgroundColor: "#2C3E50", border: "none", borderRadius: "0", fontWeight: "600" }}>CONTINUAR AL PAGO</Button>
              </Form>
            ) : (
              <Form onSubmit={confirmarReserva}>
                <h3 className="mb-4 fw-light" style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50" }}>Detalles de Pago</h3>
                {/* BUSCÁ ESTE BLOQUE EN EL PASO 2 DEL MODAL Y REEMPLAZALO */}
<div className="p-3 mb-4" style={{ 
  backgroundColor: "#F8F9FA", 
  borderLeft: "4px solid #C5A059",
  display: "block" // Aseguramos que el contenedor se vea
}}>
  <h4 className="fw-bold mb-0" style={{ color: "#2C3E50 !important" }}>
    {/* Aquí forzamos el color del texto label */}
    <span style={{ color: "#2C3E50", display: "inline-block" }}>
      Total a abonar: 
    </span>
    {/* Aquí el monto en dorado */}
    <span style={{ color: "#C5A059", marginLeft: "10px" }}>
      ${reserva.total}
    </span>
  </h4>
</div>



                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold text-uppercase" style={{ color: "#2C3E50" }}>Email de confirmación</Form.Label>
                  <Form.Control type="email" required onChange={(e) => setReserva({ ...reserva, email: e.target.value })} className="border-0 border-bottom rounded-0 px-0 shadow-none" style={{ color: "#2C3E50" }} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold text-uppercase" style={{ color: "#2C3E50" }}>Número de Tarjeta</Form.Label>
                  <Form.Control required value={pagoVisual.tarjeta} onChange={(e) => handleTarjetaChange(e.target.value)} placeholder="0000 0000 0000 0000" className="border-0 border-bottom rounded-0 px-0 shadow-none" style={{ color: "#2C3E50" }} />
                </Form.Group>
                <Row className="mb-4">
                  {/* Buscá el campo de Vencimiento en el Paso 2 y reemplazalo por este */}
<Col xs={7}>
  <Form.Label className="small fw-bold text-uppercase" style={{ color: "#2C3E50" }}>
    Vencimiento
  </Form.Label>
  <Form.Control 
    required 
    value={pagoVisual.vencimiento} 
    onChange={(e) => {
      handleVencimientoChange(e.target.value);
      setErrorFechas(""); // Limpiamos errores previos al escribir
    }} 
    placeholder="MM/AA" 
    className="border-0 border-bottom rounded-0 px-0 shadow-none" 
    style={{ color: "#2C3E50" }} 
  />
</Col>

                  <Col xs={5}><Form.Label className="small fw-bold text-uppercase" style={{ color: "#2C3E50" }}>CVV</Form.Label><Form.Control required maxLength={4} onChange={(e) => e.target.value = e.target.value.replace(/\D/g, "")} placeholder="123" className="border-0 border-bottom rounded-0 px-0 shadow-none" style={{ color: "#2C3E50" }} /></Col>
                </Row>
                <Button type="submit" className="flex-grow-1 w-100 py-3" style={{ backgroundColor: "#C5A059", border: "none", borderRadius: "0", fontWeight: "600", letterSpacing: "1px" }}>PROCESAR PAGO</Button>
              </Form>
            )}
          </Col>
        </Row>
      </Modal>

      <style>{`
            
            /* Forzamos el color de los encabezados en el modal para que no sean blancos */
        .modal-body h3, .modal-body h4 {
          color: #2C3E50 !important;
        }
      
        /* Estilo específico para que el label del total sea siempre visible */
        .modal-body .fw-bold {
          color: #2C3E50;
        }
      
        /* Esto obliga a que todos los h4 dentro de las cards tengan el color correcto */
        .room-card h4 { 
          color: #2C3E50 !important; 
          opacity: 1 !important;
        }
      
        /* El efecto hover opcional (si querés que cambie a dorado al pasar el mouse) */
        .room-card:hover h4 { 
          color: #C5A059 !important; 
        }
      
        .react-datepicker-wrapper { width: 100%; }
        .react-datepicker__input-container input { 
          width: 100%; 
          cursor: pointer; 
          border-bottom: 1px solid #dee2e6 !important; 
          color: #2C3E50 !important; 
        }
        
        /* Asegura que los textos del modal no se vean lavados */
        .modal-content {
          color: #2C3E50 !important;
        }
      `}</style>

    </div>
  );
}
