import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, Button, Card, Container, Alert, Spinner } from "react-bootstrap";
import NavbarUsuario from "../components/NavBarUsuario";
import { supabase } from "../utils/supabaseClient";
import { sanitizeAlphanumeric } from "../utils/validation";

function Login() {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    try {
      const { data: user, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('usuario', usuario.trim())
        .eq('password', password.trim())
        .maybeSingle();

      if (error) {
        setErrorMsg("Error técnico: " + error.message);
        setIsLoading(false);
        return;
      }

      if (!user) {
        setErrorMsg("Credenciales incorrectas.");
        setIsLoading(false);
        return;
      }

      localStorage.setItem("usuarioActual", JSON.stringify(user));

      if (user.rol === "superadmin" || user.rol === "admin") {
        navigate("/admin");
      } else if (user.rol === "operador") {
        navigate("/operador");
      } else {
        navigate("/");
      }
    } catch (err) {
      setErrorMsg("Error crítico de conexión.");
      setIsLoading(false);
    }
  };

  return (
    <div style={{ 
      backgroundColor: "#FDFCFB", 
      minHeight: "100vh", 
      display: "flex", 
      flexDirection: "column",
      backgroundImage: "linear-gradient(rgba(0,0,0,0.1), rgba(0,0,0,0.1)), url('https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1920&auto=format&fit=crop')",
      backgroundSize: "cover",
      backgroundPosition: "center"
    }}>
      <NavbarUsuario />
      
      <Container className="d-flex justify-content-center align-items-center flex-grow-1">
        <Card 
          style={{ 
            width: "28rem", 
            borderRadius: "8px", 
            border: "none",
            backgroundColor: "#FFFFFF",
            boxShadow: "0 15px 35px rgba(0,0,0,0.2)"
          }} 
          className="p-4 p-md-5"
        >
          <Card.Body>
            <div className="text-center mb-5">
              <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#2C3E50", fontSize: "2.2rem" }}>
                Paradise <span style={{ color: "#C5A059" }}>Staff</span>
              </h2>
              <div style={{ width: "40px", height: "1px", backgroundColor: "#C5A059", margin: "15px auto" }}></div>
              <p className="text-muted small text-uppercase" style={{ letterSpacing: "2px", fontWeight: "600" }}>Acceso Privado</p>
            </div>
            
            {errorMsg && (
              <Alert variant="danger" className="py-2 small border-0 bg-danger bg-opacity-10 text-center rounded-0 mb-4">
                {errorMsg}
              </Alert>
            )}

            <Form onSubmit={handleLogin}>
              <Form.Group className="mb-4">
                <Form.Label className="small text-uppercase fw-bold" style={{ color: "#2C3E50", letterSpacing: "1px" }}>
                  Usuario
                </Form.Label>
                <Form.Control
                  type="text"
                  value={usuario}
                  onChange={(e) => setUsuario(sanitizeAlphanumeric(e.target.value))}
                  placeholder="Ej: mateo_admin"
                  className="border-0 border-bottom rounded-0 px-0 shadow-none bg-transparent"
                  style={{ borderColor: "#dee2e6", color: "#2C3E50" }}
                  required
                />
              </Form.Group>

              <Form.Group className="mb-5">
                <Form.Label className="small text-uppercase fw-bold" style={{ color: "#2C3E50", letterSpacing: "1px" }}>
                  Contraseña
                </Form.Label>
                <Form.Control
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="border-0 border-bottom rounded-0 px-0 shadow-none bg-transparent"
                  style={{ borderColor: "#dee2e6", color: "#2C3E50" }}
                  required
                />
              </Form.Group>

              <Button 
                type="submit" 
                className="w-100 py-3 mt-2 border-0"
                style={{ 
                  backgroundColor: "#2C3E50", 
                  borderRadius: "4px", 
                  letterSpacing: "2px", 
                  fontWeight: "600"
                }}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Spinner
                    as="span"
                    animation="border"
                    size="sm"
                    role="status"
                    aria-hidden="true"
                  />
                ) : (
                  "ENTRAR AL SISTEMA"
                )}
              </Button>
            </Form>
          </Card.Body>
        </Card>
      </Container>

      <style>{`
        input::placeholder { color: #adb5bd !important; font-size: 0.9rem; font-style: italic; }
        .form-control:focus { border-bottom: 2px solid #C5A059 !important; transition: 0.3s; }
        label { margin-bottom: 8px; }
      `}</style>
    </div>
  );
}

export default Login;
