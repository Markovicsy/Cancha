-- =====================================================================
-- CanchaPro: alquiler de canchas deportivas
-- Base de datos relacional para MySQL 8 (InnoDB). Importes en guaranies
-- 21 tablas + datos de ejemplo iguales a los de la web
--
-- En MySQL Workbench: File > Open SQL Script, y ejecutar con el rayo.
-- ATENCION: borra y vuelve a crear la base canchapro_bd si ya existe.
-- =====================================================================
SET NAMES utf8mb4;
DROP DATABASE IF EXISTS canchapro_bd;
CREATE DATABASE canchapro_bd DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE canchapro_bd;

CREATE TABLE roles (
  id_rol INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_rol),
  UNIQUE INDEX uq_roles_nombre (nombre)
) ENGINE = InnoDB COMMENT = 'Roles del sistema: admin y cliente';

CREATE TABLE usuarios (
  id_usuario INT(11) NOT NULL AUTO_INCREMENT,
  id_rol INT(11) NOT NULL,
  nombre_completo VARCHAR(100) NOT NULL,
  email VARCHAR(120) NULL DEFAULT NULL,
  clave_hash VARCHAR(255) NULL DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  fecha_alta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario),
  UNIQUE INDEX uq_usuarios_email (email),
  INDEX idx_usuarios_id_rol (id_rol),
  CONSTRAINT fk_usuarios_roles FOREIGN KEY (id_rol) REFERENCES roles (id_rol) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Cuentas de acceso; clave_hash NULL = cliente sin acceso web';

CREATE TABLE clientes (
  id_cliente INT(11) NOT NULL AUTO_INCREMENT,
  id_usuario INT(11) NOT NULL,
  telefono VARCHAR(25) NOT NULL,
  documento VARCHAR(20) NULL DEFAULT NULL,
  PRIMARY KEY (id_cliente),
  UNIQUE INDEX uq_clientes_id_usuario (id_usuario),
  CONSTRAINT fk_clientes_usuarios FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Datos de contacto del cliente (1:1 con usuarios)';

CREATE TABLE complejos (
  id_complejo INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  razon_social VARCHAR(120) NOT NULL,
  ruc VARCHAR(20) NOT NULL,
  direccion VARCHAR(150) NOT NULL,
  telefono VARCHAR(25) NOT NULL,
  porcentaje_iva DECIMAL(5,2) NOT NULL DEFAULT 10.00,
  horas_cancelacion INT(11) NOT NULL DEFAULT 24,
  porcentaje_reembolso DECIMAL(5,2) NOT NULL DEFAULT 50.00,
  PRIMARY KEY (id_complejo),
  UNIQUE INDEX uq_complejos_ruc (ruc)
) ENGINE = InnoDB COMMENT = 'Datos fiscales y politica de cancelacion';

CREATE TABLE horarios_atencion (
  id_horario INT(11) NOT NULL AUTO_INCREMENT,
  id_complejo INT(11) NOT NULL,
  dia_semana TINYINT(1) NOT NULL,
  abierto TINYINT(1) NOT NULL DEFAULT 1,
  hora_apertura TIME NOT NULL,
  hora_cierre TIME NOT NULL,
  PRIMARY KEY (id_horario),
  UNIQUE INDEX uq_horarios_complejo_dia (id_complejo, dia_semana),
  CONSTRAINT fk_horarios_atencion_complejos FOREIGN KEY (id_complejo) REFERENCES complejos (id_complejo) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Horario por dia (0 = domingo)';

CREATE TABLE deportes (
  id_deporte INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(50) NOT NULL,
  descripcion VARCHAR(150) NULL DEFAULT NULL,
  imagen_url VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (id_deporte),
  UNIQUE INDEX uq_deportes_nombre (nombre)
) ENGINE = InnoDB COMMENT = 'Deportes ofrecidos';

CREATE TABLE tipos_superficie (
  id_superficie INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(50) NOT NULL,
  PRIMARY KEY (id_superficie),
  UNIQUE INDEX uq_tipos_superficie_nombre (nombre)
) ENGINE = InnoDB COMMENT = 'Superficies de cancha';

CREATE TABLE estados_cancha (
  id_estado_cancha INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_estado_cancha),
  UNIQUE INDEX uq_estados_cancha_nombre (nombre)
) ENGINE = InnoDB COMMENT = 'Activa, Mantenimiento, Inactiva';

CREATE TABLE canchas (
  id_cancha INT(11) NOT NULL AUTO_INCREMENT,
  id_complejo INT(11) NOT NULL,
  id_deporte INT(11) NOT NULL,
  id_superficie INT(11) NOT NULL,
  id_estado_cancha INT(11) NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  precio_hora DECIMAL(10,2) NOT NULL,
  capacidad INT(11) NOT NULL,
  techada TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id_cancha),
  UNIQUE INDEX uq_canchas_complejo_nombre (id_complejo, nombre),
  INDEX idx_canchas_id_deporte (id_deporte),
  INDEX idx_canchas_id_superficie (id_superficie),
  INDEX idx_canchas_id_estado_cancha (id_estado_cancha),
  CONSTRAINT fk_canchas_complejos FOREIGN KEY (id_complejo) REFERENCES complejos (id_complejo) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_canchas_deportes FOREIGN KEY (id_deporte) REFERENCES deportes (id_deporte) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_canchas_tipos_superficie FOREIGN KEY (id_superficie) REFERENCES tipos_superficie (id_superficie) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_canchas_estados_cancha FOREIGN KEY (id_estado_cancha) REFERENCES estados_cancha (id_estado_cancha) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Canchas alquilables';

CREATE TABLE servicios (
  id_servicio INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(80) NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id_servicio),
  UNIQUE INDEX uq_servicios_nombre (nombre)
) ENGINE = InnoDB COMMENT = 'Extras que se suman a la reserva';

CREATE TABLE servicio_deporte (
  id_servicio INT(11) NOT NULL,
  id_deporte INT(11) NOT NULL,
  PRIMARY KEY (id_servicio, id_deporte),
  INDEX idx_servicio_deporte_id_deporte (id_deporte),
  CONSTRAINT fk_servicio_deporte_servicios FOREIGN KEY (id_servicio) REFERENCES servicios (id_servicio) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_servicio_deporte_deportes FOREIGN KEY (id_deporte) REFERENCES deportes (id_deporte) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'N:M entre servicios y deportes';

CREATE TABLE promociones (
  id_promocion INT(11) NOT NULL AUTO_INCREMENT,
  codigo VARCHAR(20) NOT NULL,
  descripcion VARCHAR(150) NULL DEFAULT NULL,
  porcentaje DECIMAL(5,2) NOT NULL,
  fecha_desde DATE NOT NULL,
  fecha_hasta DATE NOT NULL,
  activa TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id_promocion),
  UNIQUE INDEX uq_promociones_codigo (codigo)
) ENGINE = InnoDB COMMENT = 'Codigos de descuento con vigencia';

CREATE TABLE estados_reserva (
  id_estado_reserva INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_estado_reserva),
  UNIQUE INDEX uq_estados_reserva_nombre (nombre)
) ENGINE = InnoDB COMMENT = 'Pendiente, Confirmada, Finalizada, Cancelada';

CREATE TABLE reservas (
  id_reserva INT(11) NOT NULL AUTO_INCREMENT,
  id_cliente INT(11) NOT NULL,
  id_cancha INT(11) NOT NULL,
  id_promocion INT(11) NULL DEFAULT NULL,
  id_estado_reserva INT(11) NOT NULL,
  fecha DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  precio_hora DECIMAL(10,2) NOT NULL,
  porcentaje_descuento DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_reserva),
  INDEX idx_reservas_cancha_fecha (id_cancha, fecha, hora_inicio),
  INDEX idx_reservas_fecha (fecha),
  INDEX idx_reservas_id_cliente (id_cliente),
  INDEX idx_reservas_id_promocion (id_promocion),
  INDEX idx_reservas_id_estado_reserva (id_estado_reserva),
  CONSTRAINT fk_reservas_clientes FOREIGN KEY (id_cliente) REFERENCES clientes (id_cliente) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_reservas_canchas FOREIGN KEY (id_cancha) REFERENCES canchas (id_cancha) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_reservas_promociones FOREIGN KEY (id_promocion) REFERENCES promociones (id_promocion) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_reservas_estados_reserva FOREIGN KEY (id_estado_reserva) REFERENCES estados_reserva (id_estado_reserva) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Turnos; precio_hora y descuento quedan fijos al reservar';

CREATE TABLE reserva_servicio (
  id_reserva INT(11) NOT NULL,
  id_servicio INT(11) NOT NULL,
  cantidad INT(11) NOT NULL DEFAULT 1,
  precio_unitario DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id_reserva, id_servicio),
  INDEX idx_reserva_servicio_id_servicio (id_servicio),
  CONSTRAINT fk_reserva_servicio_reservas FOREIGN KEY (id_reserva) REFERENCES reservas (id_reserva) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_reserva_servicio_servicios FOREIGN KEY (id_servicio) REFERENCES servicios (id_servicio) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'N:M entre reservas y servicios, con cantidad y precio';

CREATE TABLE historial_estados_reserva (
  id_historial INT(11) NOT NULL AUTO_INCREMENT,
  id_reserva INT(11) NOT NULL,
  id_estado_reserva INT(11) NOT NULL,
  id_usuario INT(11) NOT NULL,
  fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  observacion VARCHAR(150) NULL DEFAULT NULL,
  PRIMARY KEY (id_historial),
  INDEX idx_historial_estados_reserva_id_reserva (id_reserva),
  INDEX idx_historial_estados_reserva_id_estado_reserva (id_estado_reserva),
  INDEX idx_historial_estados_reserva_id_usuario (id_usuario),
  CONSTRAINT fk_historial_estados_reserva_reservas FOREIGN KEY (id_reserva) REFERENCES reservas (id_reserva) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_historial_estados_reserva_estados_reserva FOREIGN KEY (id_estado_reserva) REFERENCES estados_reserva (id_estado_reserva) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_historial_estados_reserva_usuarios FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Auditoria de cambios de estado';

CREATE TABLE metodos_pago (
  id_metodo_pago INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_metodo_pago),
  UNIQUE INDEX uq_metodos_pago_nombre (nombre)
) ENGINE = InnoDB COMMENT = 'Tarjeta, Transferencia, Efectivo';

CREATE TABLE estados_pago (
  id_estado_pago INT(11) NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_estado_pago),
  UNIQUE INDEX uq_estados_pago_nombre (nombre)
) ENGINE = InnoDB COMMENT = 'Pendiente, Confirmado, Rechazado, Anulado';

CREATE TABLE pagos (
  id_pago INT(11) NOT NULL AUTO_INCREMENT,
  id_reserva INT(11) NOT NULL,
  id_metodo_pago INT(11) NOT NULL,
  id_estado_pago INT(11) NOT NULL,
  monto DECIMAL(10,2) NOT NULL,
  fecha_pago DATE NOT NULL,
  PRIMARY KEY (id_pago),
  UNIQUE INDEX uq_pagos_id_reserva (id_reserva),
  INDEX idx_pagos_fecha (fecha_pago),
  INDEX idx_pagos_id_metodo_pago (id_metodo_pago),
  INDEX idx_pagos_id_estado_pago (id_estado_pago),
  CONSTRAINT fk_pagos_reservas FOREIGN KEY (id_reserva) REFERENCES reservas (id_reserva) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pagos_metodos_pago FOREIGN KEY (id_metodo_pago) REFERENCES metodos_pago (id_metodo_pago) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pagos_estados_pago FOREIGN KEY (id_estado_pago) REFERENCES estados_pago (id_estado_pago) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Pago de la reserva (1:1)';

CREATE TABLE comprobantes (
  id_comprobante INT(11) NOT NULL AUTO_INCREMENT,
  id_pago INT(11) NOT NULL,
  numero VARCHAR(20) NOT NULL,
  fecha_emision DATE NOT NULL,
  porcentaje_iva DECIMAL(5,2) NOT NULL,
  PRIMARY KEY (id_comprobante),
  UNIQUE INDEX uq_comprobantes_id_pago (id_pago),
  UNIQUE INDEX uq_comprobantes_numero (numero),
  CONSTRAINT fk_comprobantes_pagos FOREIGN KEY (id_pago) REFERENCES pagos (id_pago) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Comprobante emitido al acreditar el pago (1:1)';

CREATE TABLE reembolsos (
  id_reembolso INT(11) NOT NULL AUTO_INCREMENT,
  id_pago INT(11) NOT NULL,
  monto DECIMAL(10,2) NOT NULL,
  fecha DATE NOT NULL,
  motivo VARCHAR(150) NOT NULL,
  PRIMARY KEY (id_reembolso),
  UNIQUE INDEX uq_reembolsos_id_pago (id_pago),
  CONSTRAINT fk_reembolsos_pagos FOREIGN KEY (id_pago) REFERENCES pagos (id_pago) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB COMMENT = 'Devolucion por cancelacion (1:1)';

-- ---------------------------------------------------------------------
-- Datos de ejemplo
-- Cuentas: admin@canchas.com / admin123 y martin.gomez@email.com / cliente123
-- ---------------------------------------------------------------------
INSERT INTO roles (id_rol, nombre) VALUES
  (1, 'admin'),
  (2, 'cliente');

INSERT INTO usuarios (id_usuario, id_rol, nombre_completo, email, clave_hash, activo) VALUES
  (1, 1, 'Administrador', 'admin@canchas.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 1),
  (2, 2, 'Martín Gómez', 'martin.gomez@email.com', '09a31a7001e261ab1e056182a71d3cf57f582ca9a29cff5eb83be0f0549730a9', 1),
  (3, 2, 'Lucía Fernández', 'lucia.fernandez@email.com', '09a31a7001e261ab1e056182a71d3cf57f582ca9a29cff5eb83be0f0549730a9', 1),
  (4, 2, 'Carlos Pérez', 'carlos.perez@email.com', '09a31a7001e261ab1e056182a71d3cf57f582ca9a29cff5eb83be0f0549730a9', 1),
  (5, 2, 'Sofía Romero', 'sofia.romero@email.com', NULL, 1);

INSERT INTO clientes (id_cliente, id_usuario, telefono, documento) VALUES
  (1, 2, '+595 981 555 001', '4.111.222'),
  (2, 3, '+595 971 555 002', '4.222.333'),
  (3, 4, '+595 982 555 003', '3.333.444'),
  (4, 5, '+595 991 555 004', NULL);

INSERT INTO complejos (id_complejo, nombre, razon_social, ruc, direccion, telefono, porcentaje_iva, horas_cancelacion, porcentaje_reembolso) VALUES
  (1, 'CanchaPro', 'CanchaPro Complejo Deportivo S.A.', '80000000-0', 'Avda. del Deporte 1250, Asunción', '+595 21 555 000', 10, 24, 50);

INSERT INTO horarios_atencion (id_horario, id_complejo, dia_semana, abierto, hora_apertura, hora_cierre) VALUES
  (1, 1, 0, 1, '08:00', '23:00'),
  (2, 1, 1, 1, '08:00', '23:00'),
  (3, 1, 2, 1, '08:00', '23:00'),
  (4, 1, 3, 1, '08:00', '23:00'),
  (5, 1, 4, 1, '08:00', '23:00'),
  (6, 1, 5, 1, '08:00', '23:00'),
  (7, 1, 6, 1, '08:00', '23:00');

INSERT INTO deportes (id_deporte, nombre, descripcion, imagen_url) VALUES
  (1, 'Fútbol', 'Fútbol 5 y fútbol 7', 'https://images.pexels.com/photos/186239/pexels-photo-186239.jpeg?auto=compress&cs=tinysrgb&w=900'),
  (2, 'Pádel', 'Partidos de dobles', 'https://images.pexels.com/photos/38155778/pexels-photo-38155778.jpeg?auto=compress&cs=tinysrgb&w=900'),
  (3, 'Tenis', 'Singles y dobles', 'https://images.pexels.com/photos/13441232/pexels-photo-13441232.jpeg?auto=compress&cs=tinysrgb&w=900'),
  (4, 'Básquet', 'Cancha completa', 'https://images.pexels.com/photos/34688570/pexels-photo-34688570.jpeg?auto=compress&cs=tinysrgb&w=900');

INSERT INTO tipos_superficie (id_superficie, nombre) VALUES
  (1, 'Césped sintético'),
  (2, 'Polvo de ladrillo'),
  (3, 'Parqué'),
  (4, 'Cemento');

INSERT INTO estados_cancha (id_estado_cancha, nombre) VALUES
  (1, 'Activa'),
  (2, 'Mantenimiento'),
  (3, 'Inactiva');

INSERT INTO canchas (id_cancha, id_complejo, id_deporte, id_superficie, id_estado_cancha, nombre, precio_hora, capacidad, techada) VALUES
  (1, 1, 1, 1, 1, 'Cancha A - Fútbol 5', 120000, 10, 1),
  (2, 1, 1, 1, 1, 'Cancha B - Fútbol 7', 180000, 14, 0),
  (3, 1, 2, 1, 1, 'Cancha Pádel 1', 100000, 4, 1),
  (4, 1, 2, 1, 2, 'Cancha Pádel 2', 100000, 4, 0),
  (5, 1, 3, 2, 1, 'Cancha Tenis Central', 80000, 4, 0),
  (6, 1, 4, 3, 1, 'Gimnasio Básquet', 150000, 10, 1);

INSERT INTO servicios (id_servicio, nombre, precio, activo) VALUES
  (1, 'Pelota', 10000, 1),
  (2, 'Juego de chalecos', 15000, 1),
  (3, 'Alquiler de paleta', 20000, 1),
  (4, 'Alquiler de raqueta', 25000, 1),
  (5, 'Tubo de pelotas', 35000, 1),
  (6, 'Árbitro', 80000, 1);

INSERT INTO servicio_deporte (id_servicio, id_deporte) VALUES
  (1, 1),
  (1, 4),
  (2, 1),
  (2, 4),
  (3, 2),
  (4, 3),
  (5, 2),
  (5, 3),
  (6, 1),
  (6, 4);

INSERT INTO promociones (id_promocion, codigo, descripcion, porcentaje, fecha_desde, fecha_hasta, activa) VALUES
  (1, 'BIENVENIDA10', '10 % en tu reserva', 10, '2026-11-17', '2027-03-17', 1),
  (2, 'VERANO20', '20 % por temporada de verano', 20, '2026-10-18', '2026-12-12', 1);

INSERT INTO estados_reserva (id_estado_reserva, nombre) VALUES
  (1, 'Pendiente'),
  (2, 'Confirmada'),
  (3, 'Finalizada'),
  (4, 'Cancelada');

INSERT INTO reservas (id_reserva, id_cliente, id_cancha, id_promocion, id_estado_reserva, fecha, hora_inicio, hora_fin, precio_hora, porcentaje_descuento, fecha_creacion) VALUES
  (1, 1, 1, NULL, 3, '2026-11-29', '18:00', '19:00', 120000, 0, '2026-11-27 10:00'),
  (2, 2, 3, NULL, 3, '2026-12-02', '20:00', '21:30', 100000, 0, '2026-11-30 10:00'),
  (3, 3, 5, NULL, 3, '2026-12-05', '09:00', '10:00', 80000, 0, '2026-12-03 10:00'),
  (4, 4, 2, NULL, 3, '2026-12-08', '16:00', '18:00', 180000, 0, '2026-12-06 10:00'),
  (5, 1, 3, NULL, 4, '2026-12-11', '19:00', '20:00', 100000, 0, '2026-12-09 10:00'),
  (6, 2, 6, NULL, 3, '2026-12-13', '17:00', '19:00', 150000, 0, '2026-12-11 10:00'),
  (7, 3, 1, 1, 3, '2026-12-15', '21:00', '22:00', 120000, 10, '2026-12-13 10:00'),
  (8, 4, 5, NULL, 3, '2026-12-16', '10:00', '12:00', 80000, 0, '2026-12-14 10:00'),
  (9, 1, 1, NULL, 2, '2026-12-17', '22:00', '23:00', 120000, 0, '2026-12-15 10:00'),
  (10, 3, 3, NULL, 1, '2026-12-17', '21:00', '22:00', 100000, 0, '2026-12-15 10:00'),
  (11, 2, 5, NULL, 1, '2026-12-18', '09:00', '10:00', 80000, 0, '2026-12-16 10:00'),
  (12, 1, 2, 1, 1, '2026-12-19', '20:00', '22:00', 180000, 10, '2026-12-16 10:00'),
  (13, 4, 6, NULL, 2, '2026-12-20', '18:00', '19:30', 150000, 0, '2026-12-16 10:00'),
  (14, 2, 1, NULL, 2, '2026-12-21', '19:00', '20:00', 120000, 0, '2026-12-16 10:00');

INSERT INTO reserva_servicio (id_reserva, id_servicio, cantidad, precio_unitario) VALUES
  (1, 1, 1, 10000),
  (2, 3, 4, 20000),
  (2, 5, 1, 35000),
  (4, 6, 1, 80000),
  (4, 2, 1, 15000),
  (6, 1, 1, 10000),
  (8, 4, 2, 25000),
  (9, 1, 1, 10000),
  (9, 2, 1, 15000),
  (11, 5, 1, 35000),
  (12, 6, 1, 80000),
  (14, 1, 1, 10000);

INSERT INTO historial_estados_reserva (id_historial, id_reserva, id_estado_reserva, id_usuario, fecha_hora, observacion) VALUES
  (1, 1, 1, 2, '2026-11-27 10:00', 'Reserva creada'),
  (2, 1, 2, 2, '2026-11-27 10:05', 'Pago con tarjeta acreditado'),
  (3, 1, 3, 1, '2026-11-29 18:00', 'Ingreso registrado'),
  (4, 2, 1, 3, '2026-11-30 10:00', 'Reserva creada'),
  (5, 2, 2, 1, '2026-11-30 10:05', 'Pago con transferencia acreditado'),
  (6, 2, 3, 1, '2026-12-02 20:00', 'Ingreso registrado'),
  (7, 3, 1, 4, '2026-12-03 10:00', 'Reserva creada'),
  (8, 3, 2, 1, '2026-12-03 10:05', 'Pago con efectivo acreditado'),
  (9, 3, 3, 1, '2026-12-05 09:00', 'Ingreso registrado'),
  (10, 4, 1, 5, '2026-12-06 10:00', 'Reserva creada'),
  (11, 4, 2, 5, '2026-12-06 10:05', 'Pago con tarjeta acreditado'),
  (12, 4, 3, 1, '2026-12-08 16:00', 'Ingreso registrado'),
  (13, 5, 1, 2, '2026-12-09 10:00', 'Reserva creada'),
  (14, 5, 2, 2, '2026-12-09 10:05', 'Pago con tarjeta acreditado'),
  (15, 5, 4, 2, '2026-12-10 08:00', 'Cancelada por el cliente'),
  (16, 6, 1, 3, '2026-12-11 10:00', 'Reserva creada'),
  (17, 6, 2, 1, '2026-12-11 10:05', 'Pago con efectivo acreditado'),
  (18, 6, 3, 1, '2026-12-13 17:00', 'Ingreso registrado'),
  (19, 7, 1, 4, '2026-12-13 10:00', 'Reserva creada'),
  (20, 7, 2, 1, '2026-12-13 10:05', 'Pago con transferencia acreditado'),
  (21, 7, 3, 1, '2026-12-15 21:00', 'Ingreso registrado'),
  (22, 8, 1, 5, '2026-12-14 10:00', 'Reserva creada'),
  (23, 8, 2, 5, '2026-12-14 10:05', 'Pago con tarjeta acreditado'),
  (24, 8, 3, 1, '2026-12-16 10:00', 'Ingreso registrado'),
  (25, 9, 1, 2, '2026-12-15 10:00', 'Reserva creada'),
  (26, 9, 2, 2, '2026-12-15 10:05', 'Pago con tarjeta acreditado'),
  (27, 10, 1, 4, '2026-12-15 10:00', 'Reserva creada'),
  (28, 11, 1, 3, '2026-12-16 10:00', 'Reserva creada'),
  (29, 12, 1, 2, '2026-12-16 10:00', 'Reserva creada'),
  (30, 13, 1, 5, '2026-12-16 10:00', 'Reserva creada'),
  (31, 13, 2, 5, '2026-12-16 10:05', 'Pago con tarjeta acreditado'),
  (32, 14, 1, 3, '2026-12-16 10:00', 'Reserva creada'),
  (33, 14, 2, 3, '2026-12-16 10:05', 'Pago con tarjeta acreditado');

INSERT INTO metodos_pago (id_metodo_pago, nombre) VALUES
  (1, 'Tarjeta'),
  (2, 'Transferencia'),
  (3, 'Efectivo');

INSERT INTO estados_pago (id_estado_pago, nombre) VALUES
  (1, 'Pendiente'),
  (2, 'Confirmado'),
  (3, 'Rechazado'),
  (4, 'Anulado');

INSERT INTO pagos (id_pago, id_reserva, id_metodo_pago, id_estado_pago, monto, fecha_pago) VALUES
  (1, 1, 1, 2, 130000, '2026-11-27'),
  (2, 2, 2, 2, 265000, '2026-11-30'),
  (3, 3, 3, 2, 80000, '2026-12-03'),
  (4, 4, 1, 2, 455000, '2026-12-06'),
  (5, 5, 1, 2, 100000, '2026-12-09'),
  (6, 6, 3, 2, 310000, '2026-12-11'),
  (7, 7, 2, 2, 108000, '2026-12-13'),
  (8, 8, 1, 2, 210000, '2026-12-14'),
  (9, 9, 1, 2, 145000, '2026-12-15'),
  (10, 10, 3, 1, 100000, '2026-12-15'),
  (11, 11, 2, 1, 115000, '2026-12-16'),
  (12, 12, 2, 1, 396000, '2026-12-16'),
  (13, 13, 1, 2, 225000, '2026-12-16'),
  (14, 14, 1, 2, 130000, '2026-12-16');

INSERT INTO comprobantes (id_comprobante, id_pago, numero, fecha_emision, porcentaje_iva) VALUES
  (1, 1, 'FAC-2026-0001', '2026-11-27', 10),
  (2, 2, 'FAC-2026-0002', '2026-11-30', 10),
  (3, 3, 'FAC-2026-0003', '2026-12-03', 10),
  (4, 4, 'FAC-2026-0004', '2026-12-06', 10),
  (5, 5, 'FAC-2026-0005', '2026-12-09', 10),
  (6, 6, 'FAC-2026-0006', '2026-12-11', 10),
  (7, 7, 'FAC-2026-0007', '2026-12-13', 10),
  (8, 8, 'FAC-2026-0008', '2026-12-14', 10),
  (9, 9, 'FAC-2026-0009', '2026-12-15', 10),
  (10, 13, 'FAC-2026-0010', '2026-12-16', 10),
  (11, 14, 'FAC-2026-0011', '2026-12-16', 10);

INSERT INTO reembolsos (id_reembolso, id_pago, monto, fecha, motivo) VALUES
  (1, 5, 100000, '2026-12-10', 'Cancelada por el cliente');
