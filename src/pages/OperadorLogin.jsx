import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, Button, Container, Card } from "react-bootstrap";
import { sanitizeAlphanumeric } from "../utils/validation";

function OperadorLogin() {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();

    // Manteniendo tu lógica de búsqueda en localStorage
    const operadores = JSON.parse(localStorage.getItem("operadores")) || [];
    const operadorEncontrado = operadores.find(
      (op) => op.usuario === usuario && op.password === password
    );

    if (operadorEncontrado) {
      localStorage.setItem("operadorActivo", JSON.stringify(operadorEncontrado));
      navigate("/operador");
    } else {
      alert("Credenciales incorrectas. Verifique sus datos.");
    }
  };

  return (
    <div style={{ 
      backgroundColor: "#FDFCFB", 
      minHeight: "100vh", 
      display: "flex", 
      alignItems: "center", 
      justifyContent: "center",
      backgroundImage: "linear-gradient(rgba(255,255,255,0.8), rgba(255,255,255,0.8)), url('https://images.unsplash.com/photo-1551882547-ff43c61f3635?q=80&w=1920&auto=format&fit=crop')",
      backgroundSize: "cover"
    }}>
      <Container className="d-flex justify-content-center">
        <Card 
          style={{ width: "28rem", borderRadius: "0", border: "none" }} 
          className="shadow-lg p-4 p-md-5"
        >
          <Card.Body>
            <div className="text-center mb-5">
              <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50", fontSize: "2rem" }}>
                Paradise <span style={{ color: "#C5A059" }}>Staff</span>
              </h2>
              <div style={{ width: "40px", height: "1px", backgroundColor: "#C5A059", margin: "15px auto" }}></div>
              <p className="text-muted small text-uppercase ls-2" style={{ letterSpacing: "2px" }}>Acceso al Sistema</p>
            </div>

            <Form onSubmit={handleLogin}>
              <Form.Group className="mb-4">
                <Form.Label className="small text-muted text-uppercase fw-bold">Usuario</Form.Label>
                <Form.Control
                  type="text"
                  value={usuario}
                  onChange={(e) => setUsuario(sanitizeAlphanumeric(e.target.value))}
                  placeholder="ID de Operador"
                  className="border-0 border-bottom rounded-0 px-0 shadow-none bg-transparent"
                  required
                />
              </Form.Group>

              <Form.Group className="mb-5">
                <Form.Label className="small text-muted text-uppercase fw-bold">Contraseña</Form.Label>
                <Form.Control
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="border-0 border-bottom rounded-0 px-0 shadow-none bg-transparent"
                  required
                />
              </Form.Group>

              <Button 
                type="submit" 
                className="w-100 py-3 mb-3"
                style={{ backgroundColor: "#2C3E50", border: "none", borderRadius: "0", letterSpacing: "2px", fontWeight: "600" }}
              >
                INGRESAR
              </Button>

              <div className="text-center mt-4">
                <Button
                  variant="link"
                  className="text-muted text-decoration-none small text-uppercase"
                  style={{ fontSize: "0.7rem", letterSpacing: "1px" }}
                  onClick={() => navigate("/admin")}
                >
                  Gestión de Administrador →
                </Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </Container>
    </div>
  );
}

export default OperadorLogin;
