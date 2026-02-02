import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Container, Table, Button, Form, Row, Col, 
  Alert, Badge, Spinner, Card, Tabs, Tab, Modal 
} from "react-bootstrap";
import NavBarUsuario from "../components/NavBarUsuario";
import { sanitizeName, sanitizeAlphanumeric } from "../utils/validation";
import { supabase } from "../utils/supabaseClient";

export default function Admin() {
  const navigate = useNavigate();
  const [usuarios, setUsuarios] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [nombre, setNombre] = useState("");
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [rolSeleccionado, setRolSeleccionado] = useState("operador");
  const [editando, setEditando] = useState(null);

  const usuarioActual = useMemo(() => {
    try {
      const saved = localStorage.getItem("usuarioActual");
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  }, []);

  const fetchLogs = async () => {
    const { data } = await supabase.from('logs').select('*').order('fecha', { ascending: false }).limit(15);
    setLogs(data || []);
  };

  const fetchData = async () => {
    setLoading(true);
    const { data: users } = await supabase.from('usuarios').select('*').order('id', { ascending: true });
    setUsuarios(users || []);
    await fetchLogs();
    setLoading(false);
  };

  useEffect(() => {
    if (!usuarioActual || (usuarioActual.rol !== 'admin' && usuarioActual.rol !== 'superadmin')) {
      navigate("/");
      return;
    }
    fetchData();
  }, []);

  const registrarLog = async (accion, detalles) => {
    await supabase.from('logs').insert([{
      usuario_emisor: usuarioActual?.nombre || "Sistema",
      accion,
      detalles
    }]);
    fetchLogs();
  };

  const handleCrearUsuario = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('usuarios').insert([{ 
      nombre, usuario, password, rol: rolSeleccionado, activo: true 
    }]);

    if (error) {
      setMsg({ type: "danger", text: "Error: El usuario ya existe." });
    } else {
      await registrarLog("CREACIÓN", `Creó al usuario ${usuario}`);
      setNombre(""); setUsuario(""); setPassword("");
      fetchData();
      setMsg({ type: "success", text: "Usuario creado exitosamente." });
    }
  };

  // --- LÓGICA DE EDICIÓN ACTUALIZADA ---
  const handleUpdate = async () => {
    if (!editando) return;
    
    const { error } = await supabase.from('usuarios')
      .update({ 
        nombre: editando.nombre, 
        usuario: editando.usuario, 
        rol: editando.rol 
      })
      .eq('id', editando.id);

    if (!error) {
      await registrarLog("EDICIÓN", `Editó perfil de ${editando.usuario}`);
      setEditando(null);
      fetchData();
      setMsg({ type: "success", text: "Cambios guardados correctamente." });
    } else {
      setMsg({ type: "danger", text: "Error al actualizar datos." });
    }
  };

  const resetPassword = async (u) => {
    if (window.confirm(`¿Resetear clave de ${u.nombre} a '123456'?`)) {
      const { error } = await supabase.from('usuarios').update({ password: '123456' }).eq('id', u.id);
      if (!error) {
        await registrarLog("SEGURIDAD", `Reseteó clave de ${u.usuario}`);
        setMsg({ type: "info", text: "Clave reseteada a 123456" });
      }
    }
  };

  const toggleActivo = async (u) => {
    if (u.rol === 'superadmin') return; // No permitir desactivar al superadmin
    const { error } = await supabase.from('usuarios').update({ activo: !u.activo }).eq('id', u.id);
    if (!error) {
      await registrarLog("ESTADO", `Cambió estado de ${u.usuario} a ${!u.activo ? 'ACTIVO' : 'INACTIVO'}`);
      fetchData();
    }
  };

  // --- LÓGICA DE ELIMINACIÓN ACTUALIZADA ---
  const handleEliminar = async (u) => {
    if (u.rol === 'superadmin') {
      alert("No se puede eliminar al Superadmin del sistema.");
      return;
    }
    
    if (window.confirm(`¿Estás seguro de eliminar permanentemente a ${u.nombre}? Esta acción no se puede deshacer.`)) {
      const { error } = await supabase.from('usuarios').delete().eq('id', u.id);
      if (!error) {
        await registrarLog("ELIMINACIÓN", `Borró definitivamente a ${u.usuario}`);
        fetchData();
        setMsg({ type: "warning", text: `Usuario ${u.usuario} eliminado.` });
      }
    }
  };

  return (
    <div style={{ backgroundColor: "#F4F7F6", minHeight: "100vh", paddingTop: "100px" }}>
      <NavBarUsuario />
      <Container className="py-5">
        
        {/* Header Seccion */}
        <div className="d-flex justify-content-between align-items-center mb-5">
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50" }}>Panel de Control</h1>
            <p className="text-muted small text-uppercase ls-2 mb-0">Administración Central de Seguridad</p>
          </div>
          <Badge bg="white" className="text-dark border p-3 shadow-sm rounded-0">
            ADMIN: <span style={{color: "#C5A059"}}>{usuarioActual?.nombre}</span>
          </Badge>
        </div>
        
        {msg.text && (
          <Alert variant={msg.type} className="border-0 shadow-sm rounded-0 mb-4" dismissible onClose={() => setMsg({type:"", text:""})}>
            {msg.text}
          </Alert>
        )}

        <Tabs defaultActiveKey="usuarios" className="custom-tabs border-0 mb-5">
          <Tab eventKey="usuarios" title="👥 Gestión de Usuarios">
            
            <Card className="border-0 shadow-sm mb-5" style={{ borderRadius: "15px", borderLeft: "5px solid #C5A059" }}>
              <Card.Body className="p-4">
                <h6 className="text-muted small text-uppercase fw-bold mb-4">Registrar Nuevo Integrante</h6>
                <Form onSubmit={handleCrearUsuario}>
                  <Row className="g-3">
                    <Col md={3}><Form.Control className="border-0 border-bottom rounded-0 px-0 shadow-none" placeholder="Nombre Real" value={nombre} onChange={(e)=>setNombre(sanitizeName(e.target.value))} required /></Col>
                    <Col md={3}><Form.Control className="border-0 border-bottom rounded-0 px-0 shadow-none" placeholder="ID Usuario" value={usuario} onChange={(e)=>setUsuario(sanitizeAlphanumeric(e.target.value))} required /></Col>
                    <Col md={2}><Form.Control className="border-0 border-bottom rounded-0 px-0 shadow-none" type="password" placeholder="Clave" value={password} onChange={(e)=>setPassword(e.target.value)} required /></Col>
                    <Col md={2}>
                      <Form.Select className="border-0 border-bottom rounded-0 px-0 shadow-none text-muted" value={rolSeleccionado} onChange={(e)=>setRolSeleccionado(e.target.value)}>
                        <option value="operador">Operador</option>
                        <option value="admin">Administrador</option>
                      </Form.Select>
                    </Col>
                    <Col md={2}><Button style={{backgroundColor: "#2C3E50", border: "none"}} type="submit" className="w-100 rounded-0 py-2 fw-bold">AGREGAR</Button></Col>
                  </Row>
                </Form>
              </Card.Body>
            </Card>

            <Card className="border-0 shadow-sm" style={{ borderRadius: "15px" }}>
              <Card.Body className="p-0">
                <Table responsive hover className="mb-0 align-middle">
                  <thead style={{ backgroundColor: "#F8F9FA" }}>
                    <tr className="small text-muted" style={{ letterSpacing: "1px" }}>
                      <th className="ps-4">ACCESO</th>
                      <th>NOMBRE COMPLETO</th>
                      <th>USUARIO</th>
                      <th>ROL</th>
                      <th className="text-center">GESTIÓN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map(u => (
                      <tr key={u.id} className={!u.activo ? "opacity-50" : ""}>
                        <td className="ps-4">
                            <Form.Check 
                                type="switch" 
                                checked={u.activo} 
                                onChange={() => toggleActivo(u)} 
                                disabled={u.rol === 'superadmin'}
                            />
                        </td>
                        <td className="fw-bold" style={{color: "#2C3E50"}}>{u.nombre}</td>
                        <td className="text-muted">{u.usuario}</td>
                        <td>
                          <Badge style={{ backgroundColor: u.rol === 'admin' || u.rol === 'superadmin' ? '#C5A059' : '#2C3E50' }}>
                            {u.rol.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-3">
                            <Button size="sm" variant="link" className="text-dark p-0" onClick={() => setEditando(u)} title="Editar">✏️</Button>
                            <Button size="sm" variant="link" className="text-warning p-0" onClick={() => resetPassword(u)} title="Resetear Clave">🔑</Button>
                            {u.rol !== 'superadmin' && (
                              <Button size="sm" variant="link" className="text-danger p-0" onClick={() => handleEliminar(u)} title="Eliminar">🗑️</Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="logs" title="📜 Auditoría">
            <Card className="border-0 shadow-sm" style={{ borderRadius: "15px" }}>
              <Card.Body className="p-0">
                <Table responsive striped hover className="mb-0 align-middle">
                  <thead style={{ backgroundColor: "#2C3E50" }} className="text-white">
                    <tr className="small">
                      <th className="ps-4">FECHA Y HORA</th>
                      <th>EMISOR</th>
                      <th>ACCIÓN</th>
                      <th>DETALLES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map(l => (
                      <tr key={l.id}>
                        <td className="ps-4 small">{new Date(l.fecha).toLocaleString()}</td>
                        <td className="fw-bold text-muted">{l.usuario_emisor}</td>
                        <td><Badge bg="light" text="dark" className="border text-uppercase" style={{fontSize: "0.6rem"}}>{l.accion}</Badge></td>
                        <td className="small text-muted italic">{l.detalles}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Tab>
        </Tabs>

        {/* MODAL DE EDICIÓN */}
        <Modal show={!!editando} onHide={() => setEditando(null)} centered>
          <Modal.Header closeButton className="border-0 pb-0"></Modal.Header>
          <Modal.Body className="p-5">
            <h3 className="mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>Editar Perfil</h3>
            {editando && (
              <Form>
                <Form.Group className="mb-3">
                  <Form.Label className="small text-muted text-uppercase">Nombre Real</Form.Label>
                  <Form.Control 
                    className="border-0 border-bottom rounded-0 px-0 shadow-none" 
                    value={editando.nombre} 
                    onChange={(e)=>setEditando({...editando, nombre: sanitizeName(e.target.value)})}
                  />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label className="small text-muted text-uppercase">ID Usuario</Form.Label>
                  <Form.Control 
                    className="border-0 border-bottom rounded-0 px-0 shadow-none" 
                    value={editando.usuario} 
                    onChange={(e)=>setEditando({...editando, usuario: sanitizeAlphanumeric(e.target.value)})}
                    disabled={editando.rol === 'superadmin'}
                  />
                </Form.Group>
                <Form.Group className="mb-4">
                  <Form.Label className="small text-muted text-uppercase">Rango de Acceso</Form.Label>
                  <Form.Select 
                    className="border-0 border-bottom rounded-0 px-0 shadow-none" 
                    value={editando.rol} 
                    onChange={(e)=>setEditando({...editando, rol: e.target.value})}
                    disabled={editando.rol === 'superadmin'}
                  >
                    <option value="operador">Operador</option>
                    <option value="admin">Administrador</option>
                  </Form.Select>
                </Form.Group>
                <div className="d-flex gap-2 mt-5">
                  <Button variant="outline-dark" className="flex-grow-1 rounded-0" onClick={() => setEditando(null)}>CANCELAR</Button>
                  <Button 
                    style={{backgroundColor: "#C5A059", border: "none"}} 
                    className="flex-grow-1 rounded-0" 
                    onClick={handleUpdate}
                  >
                    GUARDAR CAMBIOS
                  </Button>
                </div>
              </Form>
            )}
          </Modal.Body>
        </Modal>
      </Container>

      <style>{`
        .ls-2 { letter-spacing: 2px; }
        .custom-tabs .nav-link { color: #95A5A6; font-weight: 600; border: none !important; padding: 15px 25px; transition: 0.3s; }
        .custom-tabs .nav-link.active { 
          color: #2C3E50 !important; 
          background: transparent !important; 
          border-bottom: 3px solid #C5A059 !important; 
        }
        .italic { font-style: italic; }
      `}</style>
    </div>
  );
}
