import { useEffect, useState, useMemo } from "react";
import { Container, Table, Badge, Button, Card, Tabs, Tab, Row, Col, Modal, Form, Spinner, Alert } from "react-bootstrap";
import NavBarUsuario from "../components/NavBarUsuario";
import { supabase } from "../utils/supabaseClient";

// Imports para el calendario avanzado
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { addDays, eachDayOfInterval, parseISO } from "date-fns";
import { registerLocale } from "react-datepicker";
import es from 'date-fns/locale/es';
registerLocale('es', es);

export default function Operador() {
  const [key, setKey] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [reservas, setReservas] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [habitaciones, setHabitaciones] = useState([]);

  // Estados de Interfaz
  const [busqueda, setBusqueda] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [procesandoPago, setProcesandoPago] = useState(false);
  
  // Lógica de Reserva/Edición
  const [selectedHab, setSelectedHab] = useState(null);
  const [editandoReserva, setEditandoReserva] = useState(null);
  const [reservaActiva, setReservaActiva] = useState(null);
  const [errorValidacion, setErrorValidacion] = useState("");
  
  const hoyStr = new Date().toISOString().split('T')[0];
  const [nuevaReserva, setNuevaReserva] = useState({
    cliente: "", dni: "", desde: hoyStr, hasta: "", total: 0
  });

  const usuarioActual = useMemo(() => {
    try {
      const saved = localStorage.getItem("usuarioActual");
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [res, con, hab] = await Promise.all([
      supabase.from('reservas').select('*, habitaciones(nombre, precio)').order('fecha_inicio', { ascending: true }),
      supabase.from('consultas').select('*').order('fecha', { ascending: false }),
      supabase.from('habitaciones').select('*').order('nombre', { ascending: true })
    ]);
    setReservas(res.data || []);
    setConsultas(con.data || []);
    setHabitaciones(hab.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  // --- LÓGICA DE BLOQUEO DE FECHAS ---
  const getFechasOcupadas = () => {
    if (!selectedHab) return [];
    const fechas = [];
    const ocupadas = reservas.filter(r => 
      r.habitacion_id === selectedHab.id && 
      r.id !== editandoReserva?.id && 
      r.estado !== 'check-out'
    );
    
    ocupadas.forEach(res => {
      const intervalo = eachDayOfInterval({
        start: parseISO(res.fecha_inicio),
        end: parseISO(res.fecha_fin)
      });
      fechas.push(...intervalo);
    });
    return fechas;
  };

  const verificarDisponibilidad = (habitacionId, inicio, fin, reservaIdOmitir = null) => {
    return !reservas.some(r => {
      if (reservaIdOmitir && r.id === reservaIdOmitir) return false;
      if (r.habitacion_id !== habitacionId || r.estado === 'check-out') return false;
      const rInicio = new Date(r.fecha_inicio + "T00:00:00");
      const rFin = new Date(r.fecha_fin + "T00:00:00");
      const sInicio = new Date(inicio + "T00:00:00");
      const sFin = new Date(fin + "T00:00:00");
      return sInicio < rFin && sFin > rInicio;
    });
  };

  const cambiarEstadoHabitacion = async (id, nuevoEstado) => {
    await supabase.from('habitaciones').update({ estado: nuevoEstado }).eq('id', id);
    fetchData();
  };

  const marcarRespondido = async (id) => {
    await supabase.from('consultas').update({ respondido: true }).eq('id', id);
    fetchData();
  };

  const handleCheckIn = async (id) => {
    await supabase.from('reservas').update({ estado: 'check-in' }).eq('id', id);
    fetchData();
  };

  const handleCheckOut = async (id) => {
    if (window.confirm("¿Confirmar salida y liberar habitación?")) {
      await supabase.from('reservas').update({ estado: 'check-out' }).eq('id', id);
      fetchData();
    }
  };

  const abrirEdicion = (reserva) => {
    setEditandoReserva(reserva);
    setSelectedHab({ ...reserva.habitaciones, id: reserva.habitacion_id });
    setNuevaReserva({
      cliente: reserva.nombre_cliente,
      dni: reserva.dni_cliente,
      desde: reserva.fecha_inicio,
      hasta: reserva.fecha_fin,
      total: reserva.total
    });
    setShowModal(true);
  };

  const procesarReserva = async () => {
    const disponible = verificarDisponibilidad(selectedHab.id, nuevaReserva.desde, nuevaReserva.hasta, editandoReserva?.id);
    if (!disponible) {
      setErrorValidacion("Conflicto de fechas.");
      return;
    }
    setProcesandoPago(true);
    setTimeout(async () => {
      const datos = {
        nombre_cliente: nuevaReserva.cliente,
        dni_cliente: nuevaReserva.dni,
        fecha_fin: nuevaReserva.hasta,
        total: nuevaReserva.total,
        estado: editandoReserva ? editandoReserva.estado : 'pendiente'
      };
      if (editandoReserva) {
        await supabase.from('reservas').update(datos).eq('id', editandoReserva.id);
      } else {
        await supabase.from('reservas').insert([{ ...datos, habitacion_id: selectedHab.id, fecha_inicio: nuevaReserva.desde }]);
      }
      setProcesandoPago(false);
      setShowModal(false);
      fetchData();
    }, 1500);
  };

  const filtradas = reservas.filter(r => r.nombre_cliente.toLowerCase().includes(busqueda.toLowerCase()) || r.dni_cliente?.includes(busqueda));

  const obtenerInfoHabitacion = (habitacionId) => {
    const hoy = new Date(); hoy.setHours(0,0,0,0);
    const actual = reservas.find(r => r.habitacion_id === habitacionId && new Date(r.fecha_inicio + "T00:00:00") <= hoy && new Date(r.fecha_fin + "T00:00:00") >= hoy && r.estado !== 'check-out');
    if (actual) return { estado: "Ocupada", color: "#E74C3C", detalle: actual.nombre_cliente };
    return { estado: "Disponible", color: "#27AE60", detalle: "Libre" };
  };

  const handleHabitacionClick = (hab, info) => {
    if (hab.estado !== 'disponible' && hab.estado !== 'Disponible') return;
    if (info.estado === "Ocupada") {
      setReservaActiva(reservas.find(r => r.habitacion_id === hab.id && r.estado !== 'check-out'));
      setShowInfoModal(true);
      return;
    }
    setEditandoReserva(null);
    setSelectedHab(hab);
    setNuevaReserva({ cliente: "", dni: "", desde: hoyStr, hasta: "", total: 0 });
    setShowModal(true);
  };

  const calcularTotal = (fechaFin) => {
    const inicio = new Date(nuevaReserva.desde + "T00:00:00");
    const fin = new Date(fechaFin + "T00:00:00");
    const noches = Math.ceil((fin - inicio) / (1000 * 60 * 60 * 24));
    if (noches > 0) {
      const p = selectedHab.precio || selectedHab.habitaciones?.precio;
      setNuevaReserva({ ...nuevaReserva, hasta: fechaFin, total: noches * p });
    }
  };

  return (
    <div style={{ backgroundColor: "#F4F7F6", minHeight: "100vh", paddingTop: "100px" }}>
      <NavBarUsuario />
      <Container className="py-5">
        
        {/* Header con estilo Dashboard */}
        <div className="d-flex justify-content-between align-items-end mb-5">
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50" }}>Consola de Operaciones</h1>
            <p className="text-muted small text-uppercase ls-2 mb-0" style={{ letterSpacing: '2px' }}>Gestión de Huéspedes y Servicios</p>
          </div>
          <div className="text-end">
             <Badge style={{ backgroundColor: "#2C3E50", padding: "10px 15px" }} className="rounded-pill shadow-sm">
               <i className="bi bi-person-circle me-2"></i> Operador: {usuarioActual?.nombre || "Mateo"}
             </Badge>
          </div>
        </div>

        {/* Buscador Estilizado */}
        <Card className="border-0 shadow-sm mb-5 p-2" style={{ borderRadius: "15px" }}>
          <Card.Body>
            <Form.Control 
              type="text" 
              placeholder="🔍 Buscar por nombre de huésped o DNI..." 
              className="border-0 bg-transparent shadow-none" 
              style={{ fontSize: "1.1rem" }}
              value={busqueda} 
              onChange={(e) => setBusqueda(e.target.value)} 
            />
          </Card.Body>
        </Card>

        <Tabs activeKey={key} onSelect={(k) => setKey(k)} className="custom-tabs border-0 mb-4">
          <Tab eventKey="dashboard" title="🏠 Resumen Hoy">
            <Row className="g-4 mt-2">
              <Col md={6}>
                <Card className="border-0 shadow-sm h-100 overflow-hidden" style={{ borderRadius: "12px" }}>
                  <div style={{ backgroundColor: "#27AE60", height: "5px" }}></div>
                  <Card.Body>
                    <h5 className="fw-bold mb-4" style={{ color: "#2C3E50" }}>Entradas Pendientes</h5>
                    <Table hover responsive borderless className="align-middle">
                      <tbody>
                        {filtradas.filter(r => r.fecha_inicio === hoyStr && r.estado === 'pendiente').map(r => (
                          <tr key={r.id}>
                            <td className="fw-semibold text-muted">{r.nombre_cliente}</td>
                            <td><Badge bg="light" text="dark" className="border">{r.habitaciones?.nombre}</Badge></td>
                            <td className="text-end"><Button size="sm" style={{backgroundColor: "#27AE60", border: "none"}} onClick={() => handleCheckIn(r.id)}>Check-In</Button></td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={6}>
                <Card className="border-0 shadow-sm h-100 overflow-hidden" style={{ borderRadius: "12px" }}>
                  <div style={{ backgroundColor: "#E74C3C", height: "5px" }}></div>
                  <Card.Body>
                    <h5 className="fw-bold mb-4" style={{ color: "#2C3E50" }}>Salidas Pendientes</h5>
                    <Table hover responsive borderless className="align-middle">
                      <tbody>
                        {filtradas.filter(r => r.fecha_fin === hoyStr && r.estado === 'check-in').map(r => (
                          <tr key={r.id}>
                            <td className="fw-semibold text-muted">{r.nombre_cliente}</td>
                            <td><Badge bg="light" text="dark" className="border">{r.habitaciones?.nombre}</Badge></td>
                            <td className="text-end"><Button size="sm" style={{backgroundColor: "#E74C3C", border: "none"}} onClick={() => handleCheckOut(r.id)}>Check-Out</Button></td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </Tab>

          <Tab eventKey="habitaciones" title="🛏️ Mapa de Planta">
            <Row className="mt-4 g-3">
              {habitaciones.map(h => {
                const info = obtenerInfoHabitacion(h.id);
                const esEspecial = h.estado !== 'disponible';
                return (
                  <Col key={h.id} xs={6} md={3} lg={2}>
                    <Card className="border-0 shadow-sm h-100 card-habitacion" 
                          style={{ cursor: 'pointer', backgroundColor: "white", transition: "0.3s" }} 
                          onClick={() => handleHabitacionClick(h, info)}>
                      <Card.Body className="text-center p-3">
                        <div style={{ color: "#2C3E50", fontWeight: "bold" }}>{h.nombre}</div>
                        <div className="small mb-3" style={{ color: esEspecial ? '#95A5A6' : info.color, fontWeight: "600", fontSize: "0.7rem" }}>
                           {esEspecial ? h.estado.toUpperCase() : info.estado.toUpperCase()}
                        </div>
                        <div style={{ fontSize: '0.65rem', color: "#7F8C8D", height: "15px" }}>{info.detalle}</div>
                        <div className="mt-3 pt-3 border-top d-flex justify-content-center gap-2">
                           <Button size="sm" variant="light" className="border p-0 px-2" style={{fontSize: '0.6rem'}} onClick={(e)=>{e.stopPropagation(); cambiarEstadoHabitacion(h.id, 'disponible')}}>D</Button>
                           <Button size="sm" variant="light" className="border p-0 px-2" style={{fontSize: '0.6rem', color: "#F39C12"}} onClick={(e)=>{e.stopPropagation(); cambiarEstadoHabitacion(h.id, 'limpieza')}}>L</Button>
                           <Button size="sm" variant="light" className="border p-0 px-2" style={{fontSize: '0.6rem', color: "#E74C3C"}} onClick={(e)=>{e.stopPropagation(); cambiarEstadoHabitacion(h.id, 'mantenimiento')}}>M</Button>
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          </Tab>

          {/* TABLA DE RESERVAS - LISTADO MAESTRO */}
<Tab eventKey="reservas" title="📋 Listado Maestro">
  <Card className="border-0 shadow-sm mt-4" style={{ borderRadius: "15px" }}>
    <Card.Body className="p-0">
      <Table responsive hover className="mb-0 align-middle">
        <thead style={{ backgroundColor: "#F8F9FA" }}>
          <tr style={{ fontSize: "0.8rem", color: "#7F8C8D", letterSpacing: "1px" }}>
            <th className="ps-4">HUÉSPED</th>
            <th>HABITACIÓN</th>
            <th>PERIODO</th>
            <th>ESTADO</th>
            <th className="text-center">ACCIONES</th>
          </tr>
        </thead>
        <tbody>
          {filtradas.map(r => (
            <tr key={r.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
              <td className="ps-4 py-3">
                <div className="fw-bold" style={{ color: "#2C3E50" }}>{r.nombre_cliente}</div>
                <div className="small text-muted">DNI: {r.dni_cliente}</div>
              </td>
              <td>
                <Badge bg="none" className="border text-dark fw-normal" style={{ fontSize: "0.75rem" }}>
                  {r.habitaciones?.nombre}
                </Badge>
              </td>
              <td className="small" style={{ color: "#34495E" }}>
                {r.fecha_inicio} <span className="text-muted">→</span> {r.fecha_fin}
              </td>
              <td>
                <Badge style={{ 
                  backgroundColor: r.estado === 'check-in' ? '#27AE60' : 
                                   r.estado === 'check-out' ? '#95A5A6' : '#F39C12',
                  fontSize: "0.65rem" 
                }}>
                  {r.estado.toUpperCase()}
                </Badge>
              </td>
              <td className="text-center">
                <div className="d-flex justify-content-center gap-2">
                  {/* BOTÓN EDITAR CON EMOJI */}
                  <Button 
                    variant="link" 
                    className="p-0 text-decoration-none" 
                    style={{ fontSize: "1.2rem", transition: "0.2s" }}
                    onClick={() => abrirEdicion(r)}
                    title="Editar Reserva"
                  >
                    📝
                  </Button>
                  
                  {/* BOTÓN ELIMINAR CON EMOJI */}
                  <Button 
                    variant="link" 
                    className="p-0 text-decoration-none" 
                    style={{ fontSize: "1.2rem", transition: "0.2s" }}
                    onClick={() => {
                      if(window.confirm("¿Eliminar reserva definitivamente?")) {
                        supabase.from('reservas').delete().eq('id', r.id).then(fetchData);
                      }
                    }}
                    title="Eliminar Reserva"
                  >
                    🗑️
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Card.Body>
  </Card>
</Tab>

          <Tab eventKey="mensajes" title="✉️ Consultas">
            <Row className="mt-4 g-4">
               {consultas.map(c => (
                 <Col key={c.id} md={6}>
                   <Card className="border-0 shadow-sm" style={{ borderLeft: c.respondido ? "4px solid #27AE60" : "4px solid #C5A059" }}>
                     <Card.Body>
                       <div className="d-flex justify-content-between align-items-start mb-3">
                         <div>
                           <h6 className="mb-0 fw-bold">{c.nombre}</h6>
                           <small className="text-muted">{c.email}</small>
                         </div>
                         {c.respondido ? <Badge bg="success">Atendido</Badge> : <Badge bg="warning" text="dark">Pendiente</Badge>}
                       </div>
                       <p className="small text-muted mb-3 italic">"{c.mensaje}"</p>
                       {!c.respondido && (
                         <Button size="sm" style={{ backgroundColor: "#2C3E50", border: "none" }} onClick={() => {window.location.href=`mailto:${c.email}`; marcarRespondido(c.id);}}>Responder vía Mail</Button>
                       )}
                     </Card.Body>
                   </Card>
                 </Col>
               ))}
            </Row>
          </Tab>
        </Tabs>
      </Container>

      {/* MODAL CREACIÓN/EDICIÓN - ESTILO PANEL */}
      <Modal show={showModal} onHide={() => !procesandoPago && setShowModal(false)} centered>
          <Modal.Header closeButton className="border-0 pb-0"></Modal.Header>
          <Modal.Body className="px-5 pb-5">
            {procesandoPago ? (
              <div className="text-center py-5">
                <Spinner animation="grow" style={{ color: "#C5A059" }} />
                <h5 className="mt-4 fw-light">Sincronizando con el servidor...</h5>
              </div>
            ) : (
              <>
                <h3 className="mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>{editandoReserva ? "Ajustar Reserva" : "Nueva Reserva"}</h3>
                <Form>
                  <Form.Group className="mb-3">
                    <Form.Label className="small text-muted text-uppercase fw-bold">Nombre del Huésped</Form.Label>
                    <Form.Control maxLength={50} className="border-0 border-bottom rounded-0 px-0 shadow-none" value={nuevaReserva.cliente} onChange={(e)=>setNuevaReserva({...nuevaReserva, cliente: e.target.value})} />
                  </Form.Group>
                  <Form.Group className="mb-4">
                    <Form.Label className="small text-muted text-uppercase fw-bold">DNI / Documento</Form.Label>
                    <Form.Control maxLength={12} className="border-0 border-bottom rounded-0 px-0 shadow-none" value={nuevaReserva.dni} onChange={(e)=>setNuevaReserva({...nuevaReserva, dni: e.target.value})} />
                  </Form.Group>
                  <Row className="mb-4">
                    <Col>
                      <Form.Label className="small text-muted text-uppercase fw-bold d-block">Llegada</Form.Label>
                      <DatePicker
                        selected={nuevaReserva.desde ? parseISO(nuevaReserva.desde) : null}
                        onChange={(date) => {
                          const f = date.toISOString().split('T')[0];
                          setNuevaReserva({ ...nuevaReserva, desde: f, hasta: "", total: 0 });
                        }}
                        minDate={editandoReserva ? null : new Date()}
                        excludeDates={getFechasOcupadas()}
                        locale="es"
                        dateFormat="dd/MM/yyyy"
                        className="border-0 border-bottom rounded-0 px-0 shadow-none form-control bg-transparent"
                      />
                    </Col>
                    <Col>
                      <Form.Label className="small text-muted text-uppercase fw-bold d-block">Salida</Form.Label>
                      <DatePicker
                        selected={nuevaReserva.hasta ? parseISO(nuevaReserva.hasta) : null}
                        onChange={(date) => calcularTotal(date.toISOString().split('T')[0])}
                        minDate={nuevaReserva.desde ? addDays(parseISO(nuevaReserva.desde), 1) : new Date()}
                        excludeDates={getFechasOcupadas()}
                        disabled={!nuevaReserva.desde}
                        locale="es"
                        dateFormat="dd/MM/yyyy"
                        className="border-0 border-bottom rounded-0 px-0 shadow-none form-control bg-transparent"
                      />
                    </Col>
                  </Row>
                  {errorValidacion && <Alert variant="danger" className="py-2 small border-0 bg-danger bg-opacity-10">{errorValidacion}</Alert>}
                  <div className="d-flex justify-content-between align-items-center mt-5 p-3" style={{backgroundColor: "#F8F9FA", borderLeft: "4px solid #C5A059"}}>
                     <span className="small text-muted fw-bold">TOTAL</span>
                     <span className="fs-3 fw-bold" style={{color: "#C5A059"}}>${nuevaReserva.total}</span>
                  </div>
                  <Button className="w-100 mt-4 py-3 border-0" style={{backgroundColor: "#2C3E50", borderRadius: "0", fontWeight: '600'}} onClick={procesarReserva} disabled={!nuevaReserva.total || !nuevaReserva.cliente}>
                    {editandoReserva ? "ACTUALIZAR DATOS" : "CONFIRMAR RESERVA"}
                  </Button>
                </Form>
              </>
            )}
          </Modal.Body>
      </Modal>

      {/* MODAL INFO OCUPANTE */}
      <Modal show={showInfoModal} onHide={() => setShowInfoModal(false)} centered>
        <Modal.Body className="p-5 text-center">
          <div style={{ color: "#C5A059", fontSize: "2rem" }} className="mb-3"><i className="bi bi-door-closed"></i></div>
          <h4 style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50" }}>{reservaActiva?.nombre_cliente}</h4>
          <p className="text-muted">DNI: {reservaActiva?.dni_cliente}</p>
          <div className="d-flex justify-content-center gap-3 mt-4 small">
            <div className="p-2 border-end pe-3" style={{ color: "#34495E" }}>Llegó: <b>{reservaActiva?.fecha_inicio}</b></div>
            <div className="p-2 ps-1" style={{ color: "#34495E" }}>Sale: <b>{reservaActiva?.fecha_fin}</b></div>
          </div>
          <Button variant="outline-dark" className="mt-4 rounded-0 px-5" onClick={() => setShowInfoModal(false)}>Cerrar</Button>
        </Modal.Body>
      </Modal>

      <style>{`
        .ls-2 { letter-spacing: 2px; }
        .custom-tabs .nav-link { color: #95A5A6; font-weight: 600; border: none !important; font-size: 0.9rem; padding: 15px 25px; }
        .custom-tabs .nav-link.active { color: #2C3E50 !important; background: transparent !important; border-bottom: 2px solid #C5A059 !important; }
        .card-habitacion:hover { transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.05) !important; }
        .italic { font-style: italic; }
        .react-datepicker-wrapper { width: 100%; }
        .react-datepicker__input-container input { width: 100%; cursor: pointer; }
        .react-datepicker__day--disabled { color: #d1d1d1 !important; text-decoration: line-through; cursor: not-allowed !important; }
        .react-datepicker__header { background-color: #f8f9fa !important; border-bottom: none !important; }
        .react-datepicker__day--selected, .react-datepicker__day--keyboard-selected { background-color: #C5A059 !important; border-radius: 0 !important; color: white !important; }
      `}</style>
    </div>
  );
}
