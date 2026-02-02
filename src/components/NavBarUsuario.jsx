import { Navbar, Nav, Container, Button } from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

function NavbarUsuario() {
  const navigate = useNavigate();
  const location = useLocation();
  const [usuarioActual, setUsuarioActual] = useState(null);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("usuarioActual"));
    setUsuarioActual(user);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem("usuarioActual");
    setUsuarioActual(null);
    navigate("/");
  };

  const panelLink =
    usuarioActual?.rol === "superadmin" || usuarioActual?.rol === "admin"
      ? "/admin"
      : usuarioActual?.rol === "operador"
      ? "/operador"
      : null;

  return (
    <Navbar 
      fixed="top" 
      expand="lg" 
      style={{ 
        backgroundColor: "rgba(253, 252, 251, 0.9)", 
        backdropFilter: "blur(10px)",
        borderBottom: "1px solid rgba(197, 160, 89, 0.2)",
        padding: "1rem 0",
        zIndex: 1050
      }}
    >
      <Container>
        <Navbar.Brand as={Link} to="/" style={{ 
          fontFamily: "'Playfair Display', serif", 
          letterSpacing: "2px", 
          color: "#2C3E50",
          fontWeight: "700" 
        }}>
          PARADISE <span style={{ color: "#C5A059" }}>HOTEL</span>
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="nav" className="border-0" />
        
        <Navbar.Collapse id="nav">
          <Nav className="ms-auto align-items-center">
            <Nav.Link as={Link} to="/" className="mx-2 text-uppercase" style={{ fontSize: "0.75rem", letterSpacing: "1px", color: "#2C3E50", fontWeight: "500" }}>Inicio</Nav.Link>
            <Nav.Link as={Link} to="/habitaciones" className="mx-2 text-uppercase" style={{ fontSize: "0.75rem", letterSpacing: "1px", color: "#2C3E50", fontWeight: "500" }}>Suites</Nav.Link>
            <Nav.Link as={Link} to="/servicios" className="mx-2 text-uppercase" style={{ fontSize: "0.75rem", letterSpacing: "1px", color: "#2C3E50", fontWeight: "500" }}>Servicios</Nav.Link>

            {/* Panel dinámico */}
            {panelLink && (
              <Nav.Link as={Link} to={panelLink} className="mx-2 text-uppercase fw-bold" style={{ fontSize: "0.75rem", color: "#C5A059" }}>
                Panel Gestión
              </Nav.Link>
            )}

            {!usuarioActual ? (
              <Nav.Link as={Link} to="/login" className="ms-lg-3">
                <Button variant="outline-dark" size="sm" style={{ borderRadius: "0", fontSize: "0.7rem", letterSpacing: "1px", textTransform: "uppercase", padding: "8px 20px" }}>
                  Staff Login
                </Button>
              </Nav.Link>
            ) : (
              <div className="d-flex align-items-center ms-lg-4 p-2 rounded" style={{ backgroundColor: "rgba(44, 62, 80, 0.05)" }}>
                <span className="me-3" style={{ fontSize: "0.85rem", color: "#2C3E50" }}>
                  <small className="text-muted text-uppercase d-block" style={{ fontSize: "0.6rem" }}>Conectado como</small>
                  <strong>{usuarioActual.nombre}</strong>
                  {usuarioActual.rol === "superadmin" && <span style={{ color: "#C5A059" }}> ⭐</span>}
                </span>
                <Button 
                  variant="link" 
                  size="sm" 
                  onClick={handleLogout}
                  className="p-0 text-danger text-decoration-none text-uppercase fw-bold"
                  style={{ fontSize: "0.65rem" }}
                >
                  Salir
                </Button>
              </div>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavbarUsuario;
