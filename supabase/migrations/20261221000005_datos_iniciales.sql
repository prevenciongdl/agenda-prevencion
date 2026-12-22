-- Catálogo y días festivos oficiales. Las descripciones son de ejemplo hasta tener las cartas descriptivas.

insert into public.configuracion (id) values (1);

insert into public.talleres (id, nombre, nombre_corto, duracion_min, solo_personal, orden, descripcion) values
('teatrino', 'Aprendiendo a cuidarme', 'Teatrino', 60, false, 1, 'Con títeres y un pequeño teatro, niñas y niños aprenden a reconocer situaciones de riesgo, a decir «no» y a pedir ayuda a una persona adulta de confianza.'),
('bullying', 'Convivencia sin violencia', 'Bullying', 60, false, 2, 'Juegos y dinámicas para identificar el acoso escolar, expresar lo que sienten y resolver conflictos en el grupo sin lastimar a nadie.'),
('pasi', 'Buscando a tu persona de confianza: Los 5 dedos de mi escudo protector', 'PASI', 60, false, 3, 'Cada dedo de la mano representa a una persona de confianza. Las niñas y los niños arman su escudo protector para saber a quién acudir.'),
('marcha', 'Marcha exploratoria', 'Marcha', 20, true, 4, 'Recorrido por el entorno del plantel para identificar puntos de riesgo.'),
('agrupamientos', 'Exhibición de agrupamientos', 'Agrupamientos', 60, true, 5, 'Presentación de los agrupamientos de la corporación ante todo el plantel.'),
('visita', 'Visita al plantel', 'Visita', null, true, 6, 'Visita del personal al plantel sin duración fija.');

-- El calendario SEP se carga después desde la página
insert into public.dias (fecha, activo, motivo) values
('2026-12-25', false, 'DIA FESTIVO: NAVIDAD'),
('2027-01-01', false, 'DIA FESTIVO: AÑO NUEVO'),
('2027-02-01', false, 'DIA FESTIVO: DIA DE LA CONSTITUCION'),
('2027-03-15', false, 'DIA FESTIVO: NATALICIO DE BENITO JUAREZ'),
('2027-05-01', false, 'DIA FESTIVO: DIA DEL TRABAJO'),
('2027-09-16', false, 'DIA FESTIVO: INDEPENDENCIA'),
('2027-11-15', false, 'DIA FESTIVO: REVOLUCION MEXICANA'),
('2027-12-25', false, 'DIA FESTIVO: NAVIDAD');
