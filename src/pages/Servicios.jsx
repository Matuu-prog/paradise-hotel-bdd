import { Container, Row, Col, Card } from "react-bootstrap";

const servicios = [
  {
    titulo: "Gastronomía de Autor",
    sub: "Restaurante & Maridaje",
    desc: "Sabores internacionales con raíces locales y una cava privada seleccionada para los paladares más exigentes.",
    imagen: "https://images.unsplash.com/photo-1724015736761-da5ad4cff19d?q=80&w=1374&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    titulo: "Bienestar Total",
    sub: "Spa & Wellness Center",
    desc: "Un santuario de calma con circuitos de aguas, sauna seco y tratamientos revitalizantes diseñados para renovar cuerpo y alma.",
    imagen: "https://images.unsplash.com/photo-1583416750470-965b2707b355?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    titulo: "Piscina Infinita",
    sub: "Climatizada & Solárium",
    desc: "Sumergite en aguas termales mientras contemplás la majestuosidad de los cerros salteños en nuestro solárium privado.",
    imagen: "https://images.unsplash.com/photo-1488345979593-09db0f85545f?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
  {
    titulo: "Green de Élite",
    sub: "Campo de Golf",
    desc: "Un desafío deportivo rodeado de naturaleza única, con 18 hoyos diseñados para integrarse al paisaje natural.",
    imagen: "https://images.unsplash.com/photo-1500932334442-8761ee4810a7?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
];

export default function Servicios() {
  return (
    <div style={{ backgroundColor: "#FDFCFB", minHeight: "100vh", paddingTop: "120px", paddingBottom: "80px" }}>
      <Container>
        {/* Cabecera */}
        <div className="text-center mb-5 pb-4">
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "3.5rem", color: "#2C3E50" }}>
            Experiencias <span style={{ color: "#C5A059" }}>Exclusivas</span>
          </h1>
          <div style={{ width: "50px", height: "1px", backgroundColor: "#C5A059", margin: "20px auto" }}></div>
          <p className="text-muted text-uppercase" style={{ letterSpacing: "3px", fontSize: "0.8rem" }}>
            Servicios diseñados para una estadía inolvidable
          </p>
        </div>

        {/* Lista de Servicios */}
        {servicios.map((s, i) => (
          <Row key={i} className={`mb-5 align-items-center ${i % 2 !== 0 ? 'flex-md-row-reverse' : ''}`}>
            {/* Imagen con efecto de profundidad */}
            <Col md={7} className="mb-4 mb-md-0">
              <div className="position-relative p-3">
                <div style={{
                  position: "absolute",
                  top: "0",
                  left: i % 2 === 0 ? "0" : "auto",
                  right: i % 2 !== 0 ? "0" : "auto",
                  width: "80%",
                  height: "100%",
                  backgroundColor: "rgba(197, 160, 89, 0.05)",
                  zIndex: 0
                }}></div>
                <img 
                  src={s.imagen} 
                  alt={s.titulo} 
                  className="img-fluid shadow-lg position-relative"
                  style={{ zIndex: 1, borderRadius: "2px", width: "100%", height: "400px", objectFit: "cover" }}
                />
              </div>
            </Col>

            {/* Texto */}
            <Col md={5} className="ps-md-5 pe-md-5">
              <div className={i % 2 !== 0 ? 'text-md-end' : 'text-md-start'}>
                <span style={{ color: "#C5A059", fontSize: "0.75rem", letterSpacing: "2px", fontWeight: "600", textTransform: "uppercase" }}>
                  {s.sub}
                </span>
                <h2 className="mt-2 mb-4" style={{ fontFamily: "'Playfair Display', serif", fontSize: "2.2rem", color: "#2C3E50" }}>
                  {s.titulo}
                </h2>
                <p className="text-muted" style={{ lineHeight: "1.8", fontSize: "1rem" }}>
                  {s.desc}
                </p>
                <div 
                  style={{ 
                    width: "40px", 
                    height: "1px", 
                    backgroundColor: "#C5A059", 
                    marginTop: "25px",
                    marginLeft: i % 2 !== 0 ? "auto" : "0",
                    marginRight: i % 2 !== 0 ? "0" : "auto"
                  }} 
                />
              </div>
            </Col>
          </Row>
        ))}
      </Container>

      <style>{`
        .img-fluid {
          transition: transform 0.6s ease;
        }
        .img-fluid:hover {
          transform: scale(1.02);
        }
      `}</style>
    </div>
  );
}
