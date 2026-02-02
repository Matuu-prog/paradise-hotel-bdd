import { Navigate } from "react-router-dom";

const RutaPrivada = ({ children, roles }) => {
  // 1. Buscamos al usuario en el localStorage
  const savedUser = localStorage.getItem("usuarioActual");
  const usuario = savedUser ? JSON.parse(savedUser) : null;

  // 2. Si no hay usuario, mandamos al Login
  if (!usuario) {
    return <Navigate to="/login" />;
  }

  // 3. Si el usuario está desactivado (punto extra de seguridad)
  if (usuario.activo === false) {
    alert("Tu cuenta ha sido desactivada. Contacta al administrador.");
    localStorage.removeItem("usuarioActual");
    return <Navigate to="/login" />;
  }

  // 4. Verificamos si el rol del usuario está dentro de los permitidos para esta ruta
  // Agregamos 'superadmin' como comodín para que siempre pueda entrar a todo
  const tienePermiso = roles.includes(usuario.rol) || usuario.rol === "superadmin";

  if (!tienePermiso) {
    // Si es un operador intentando entrar a /admin, lo mandamos a su panel
    if (usuario.rol === "operador") {
      return <Navigate to="/operador" />;
    }
    // Si no tiene rol válido, al inicio
    return <Navigate to="/" />;
  }

  // 5. Si pasó todos los filtros, mostramos el componente (children)
  return children;
};

export default RutaPrivada;
