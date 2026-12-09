-- =====================================================================
-- Obrando — datos iniciales (ejecutar después de schema.sql)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Rubros
-- ---------------------------------------------------------------------
insert into public.categories (slug, name, group_name, sort_order) values
  -- Oficios
  ('albanileria',        'Albañilería',                       'oficios', 10),
  ('plomeria',           'Plomería',                          'oficios', 20),
  ('electricidad',       'Electricidad',                      'oficios', 30),
  ('gasista',            'Gasista',                           'oficios', 40),
  ('pintura',            'Pintura',                           'oficios', 50),
  ('carpinteria',        'Carpintería',                       'oficios', 60),
  ('herreria',           'Herrería',                          'oficios', 70),
  ('techos',             'Techos y cubiertas',                'oficios', 80),
  ('durlock',            'Durlock y yesería',                 'oficios', 90),
  ('pisos-revestimientos','Pisos y revestimientos',           'oficios', 100),
  ('climatizacion',      'Aire acondicionado y climatización','oficios', 110),
  ('impermeabilizacion', 'Impermeabilización',                'oficios', 120),
  ('aberturas',          'Aberturas y vidriería',             'oficios', 130),
  ('cerrajeria',         'Cerrajería',                        'oficios', 140),
  ('jardineria',         'Jardinería y paisajismo',           'oficios', 150),
  ('piscinas',           'Piscinas',                          'oficios', 160),
  ('demolicion',         'Demolición y excavación',           'oficios', 170),
  ('energia-solar',      'Energía solar',                     'oficios', 180),
  ('ayudante-de-obra',   'Ayudante y peón de obra',           'oficios', 190),
  -- Profesionales
  ('arquitectura',       'Arquitectura',                      'profesionales', 200),
  ('ingenieria-civil',   'Ingeniería civil',                  'profesionales', 210),
  ('maestro-mayor-de-obras','Maestro mayor de obras',         'profesionales', 220),
  ('agrimensura',        'Agrimensura',                       'profesionales', 230),
  ('seguridad-e-higiene','Seguridad e higiene',               'profesionales', 240),
  ('direccion-de-obra',  'Dirección y supervisión de obra',   'profesionales', 250),
  -- Empresas y servicios
  ('constructora',       'Constructora / contratista general','empresas', 300),
  ('maquinaria',         'Alquiler de maquinaria',            'empresas', 310),
  ('fletes-volquetes',   'Fletes y volquetes',                'empresas', 320),
  ('otros',              'Otros',                             'empresas', 999);

-- ---------------------------------------------------------------------
-- Zonas (arranque en Argentina: CABA + principales partidos del GBA)
-- ---------------------------------------------------------------------
insert into public.zones (slug, name, level, country_code) values
  ('argentina', 'Argentina', 'country', 'AR');

insert into public.zones (slug, name, level, parent_id, country_code)
select v.slug, v.name, 'province', z.id, 'AR'
  from (values ('caba', 'Ciudad Autónoma de Buenos Aires'),
               ('buenos-aires', 'Provincia de Buenos Aires')) as v(slug, name)
  cross join (select id from public.zones where slug = 'argentina') z;

-- Barrios de CABA
insert into public.zones (slug, name, level, parent_id, country_code)
select v.slug, v.name, 'area', z.id, 'AR'
  from (values
    ('agronomia', 'Agronomía'), ('almagro', 'Almagro'), ('balvanera', 'Balvanera'),
    ('barracas', 'Barracas'), ('belgrano', 'Belgrano'), ('boedo', 'Boedo'),
    ('caballito', 'Caballito'), ('chacarita', 'Chacarita'), ('coghlan', 'Coghlan'),
    ('colegiales', 'Colegiales'), ('constitucion', 'Constitución'), ('flores', 'Flores'),
    ('floresta', 'Floresta'), ('la-boca', 'La Boca'), ('la-paternal', 'La Paternal'),
    ('liniers', 'Liniers'), ('mataderos', 'Mataderos'), ('monte-castro', 'Monte Castro'),
    ('montserrat', 'Montserrat'), ('nueva-pompeya', 'Nueva Pompeya'), ('nunez', 'Núñez'),
    ('palermo', 'Palermo'), ('parque-avellaneda', 'Parque Avellaneda'),
    ('parque-chacabuco', 'Parque Chacabuco'), ('parque-chas', 'Parque Chas'),
    ('parque-patricios', 'Parque Patricios'), ('puerto-madero', 'Puerto Madero'),
    ('recoleta', 'Recoleta'), ('retiro', 'Retiro'), ('saavedra', 'Saavedra'),
    ('san-cristobal', 'San Cristóbal'), ('san-nicolas', 'San Nicolás'),
    ('san-telmo', 'San Telmo'), ('velez-sarsfield', 'Vélez Sarsfield'),
    ('versalles', 'Versalles'), ('villa-crespo', 'Villa Crespo'),
    ('villa-del-parque', 'Villa del Parque'), ('villa-devoto', 'Villa Devoto'),
    ('villa-general-mitre', 'Villa General Mitre'), ('villa-lugano', 'Villa Lugano'),
    ('villa-luro', 'Villa Luro'), ('villa-ortuzar', 'Villa Ortúzar'),
    ('villa-pueyrredon', 'Villa Pueyrredón'), ('villa-real', 'Villa Real'),
    ('villa-riachuelo', 'Villa Riachuelo'), ('villa-santa-rita', 'Villa Santa Rita'),
    ('villa-soldati', 'Villa Soldati'), ('villa-urquiza', 'Villa Urquiza')
  ) as v(slug, name)
  cross join (select id from public.zones where slug = 'caba') z;

-- Partidos del Gran Buenos Aires (punto de partida, se puede ampliar)
insert into public.zones (slug, name, level, parent_id, country_code)
select v.slug, v.name, 'area', z.id, 'AR'
  from (values
    ('vicente-lopez', 'Vicente López'), ('san-isidro', 'San Isidro'), ('san-fernando', 'San Fernando'),
    ('tigre', 'Tigre'), ('san-martin', 'San Martín'), ('tres-de-febrero', 'Tres de Febrero'),
    ('hurlingham', 'Hurlingham'), ('ituzaingo', 'Ituzaingó'), ('moron', 'Morón'),
    ('san-miguel', 'San Miguel'), ('malvinas-argentinas', 'Malvinas Argentinas'),
    ('jose-c-paz', 'José C. Paz'), ('moreno', 'Moreno'), ('merlo', 'Merlo'),
    ('la-matanza', 'La Matanza'), ('lomas-de-zamora', 'Lomas de Zamora'), ('lanus', 'Lanús'),
    ('avellaneda', 'Avellaneda'), ('quilmes', 'Quilmes'), ('berazategui', 'Berazategui'),
    ('florencio-varela', 'Florencio Varela'), ('almirante-brown', 'Almirante Brown'),
    ('esteban-echeverria', 'Esteban Echeverría'), ('ezeiza', 'Ezeiza')
  ) as v(slug, name)
  cross join (select id from public.zones where slug = 'buenos-aires') z;
