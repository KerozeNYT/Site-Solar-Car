/**
 * The cars a visitor can name (src/js/voiture.js): « Golf », typed once, gives the category of the
 * window tint prices (content/pricing.js, tintVehicles) on every page. The categories follow the
 * workshop's own examples: the compact cars go with the Audi A3, the small SUVs with the Peugeot
 * 3008, the coupés with a large rear window with the saloons. A car that is not here is asked by its
 * shape. The same list writes the table of the price guide.
 *
 * « Volkswagen|Golf »: the make can go (« votre Golf »); « Audi A3 »: it stays (« votre Audi A3 »).
 */
export const voitures = {
  'petite-citadine': [
    'Renault|Clio', 'Renault|Twingo', 'Renault 5', 'Renault|Zoé', 'Peugeot|208', 'Peugeot|207', 'Peugeot|206', 'Peugeot|108',
    'Citroën|C3', 'Citroën|C1', 'DS 3', 'Dacia|Sandero', 'Volkswagen|Polo', 'Volkswagen|Up', 'Opel|Corsa', 'Ford|Fiesta',
    'Toyota|Yaris', 'Fiat 500', 'Abarth 595', 'Audi A1', 'Mini 3 portes', 'Mini 5 portes', 'Seat|Ibiza', 'Skoda|Fabia',
    'Hyundai i10', 'Hyundai i20', 'Kia|Picanto', 'Suzuki|Swift', 'Nissan|Micra', 'Mazda 2', 'Alfa Romeo|MiTo',
  ],
  citadine: [
    'Volkswagen|Golf', 'Volkswagen ID.3', 'Peugeot|308', 'Peugeot|307', 'Renault|Mégane', 'Audi A3', 'BMW Série 1', 'Mercedes Classe A',
    'Citroën|C4', 'Ford|Focus', 'Opel|Astra', 'Seat|Leon', 'Cupra|Leon', 'Cupra|Born', 'Toyota|Corolla', 'Toyota|Auris',
    'Kia Ceed', 'Hyundai i30', 'Honda|Civic', 'Mazda 3', 'MG4', 'Volvo V40', 'Alfa Romeo|Giulietta', 'Skoda|Scala', 'Nissan|Leaf',
  ],
  berline: [
    'BMW Série 3', 'BMW Série 5', 'BMW Série 2 Gran Coupé', 'BMW Série 4 Gran Coupé', 'BMW i4', 'Audi A4', 'Audi A5 Coupé', 'Audi A5 Sportback', 'Audi A6',
    'Mercedes Classe C', 'Mercedes Classe C Coupé', 'Mercedes Classe E', 'Mercedes CLA', 'Peugeot|508', 'Volkswagen|Arteon',
    'Skoda|Octavia', 'Skoda|Superb', 'Renault|Talisman', 'Alfa Romeo|Giulia', 'Opel|Insignia', 'Volvo S60', 'Jaguar XE', 'Jaguar XF',
    'Porsche|Panamera', 'Porsche|Taycan',
  ],
  cabriolet: [
    'Audi A3 Cabriolet', 'Audi A4 Cabriolet', 'Audi A5 Cabriolet', 'BMW Série 2 Cabriolet', 'BMW Série 3 Cabriolet', 'BMW Série 4 Cabriolet',
    'Mini Cabrio', 'Peugeot|206 CC', 'Peugeot|207 CC', 'Peugeot|308 CC', 'Renault|Mégane CC', 'Volkswagen|Golf Cabriolet', 'Volkswagen|Eos',
  ],
  coupe: ['BMW Série 2 Coupé', 'BMW M2', 'Audi TT', 'Toyota GR86', 'Toyota GT86', 'Subaru BRZ', 'Alfa Romeo|GT', 'Renault|Mégane Coupé', 'Volkswagen|Scirocco'],
  break: [
    'Audi A4 Avant', 'Audi A6 Avant', 'Audi RS6', 'BMW Série 3 Touring', 'BMW Série 5 Touring', 'Mercedes Classe C Break', 'Mercedes Classe E Break',
    'Mercedes CLA Shooting Brake', 'Peugeot|308 SW', 'Peugeot|508 SW', 'Renault|Mégane Estate', 'Renault|Clio Estate', 'Volkswagen|Golf SW',
    'Volkswagen|Passat SW', 'Skoda|Fabia Combi', 'Skoda|Octavia Combi', 'Skoda|Superb Combi', 'Seat|Leon Sportstourer', 'Cupra|Leon Sportstourer',
    'Ford|Focus SW', 'Opel|Astra Sports Tourer', 'Toyota|Corolla Touring Sports', 'Kia Ceed SW', 'Volvo V60', 'Volvo V90',
  ],
  monospace: [
    'Renault|Espace', 'Renault|Scénic', 'Volkswagen|Touran', 'Volkswagen|Sharan', 'Citroën|C4 Picasso', 'Citroën|Grand C4 Picasso',
    'Citroën|Grand C4 SpaceTourer', 'Ford|C-Max', 'Ford|S-Max', 'Seat|Alhambra', 'Opel|Zafira', 'BMW Série 2 Active Tourer', 'Mercedes Classe B', 'Dacia|Lodgy',
  ],
  suv: [
    'Peugeot|2008', 'Peugeot|3008', 'Peugeot|5008', 'Renault|Captur', 'Renault|Kadjar', 'Renault|Austral', 'Renault|Arkana', 'Renault|Koleos',
    'Dacia|Duster', 'Citroën|C3 Aircross', 'Citroën|C5 Aircross', 'DS 7', 'Volkswagen|T-Cross', 'Volkswagen|T-Roc', 'Volkswagen|Tiguan',
    'Volkswagen|Touareg', 'Volkswagen ID.4', 'Audi Q2', 'Audi Q3', 'Audi Q5', 'Audi Q7', 'Audi Q8', 'BMW X1', 'BMW X2', 'BMW X3', 'BMW X4', 'BMW X5', 'BMW X6',
    'Mercedes GLA', 'Mercedes GLB', 'Mercedes GLC', 'Mercedes GLE', 'Toyota C-HR', 'Toyota|RAV4', 'Toyota|Yaris Cross', 'Nissan|Juke', 'Nissan|Qashqai',
    'Nissan|X-Trail', 'Hyundai|Kona', 'Hyundai|Tucson', 'Kia|Niro', 'Kia|Sportage', 'Ford|Puma', 'Ford|Kuga', 'Seat|Arona', 'Seat|Ateca', 'Cupra|Formentor',
    'Skoda|Kamiq', 'Skoda|Karoq', 'Skoda|Kodiaq', 'Opel|Mokka', 'Opel|Grandland', 'Volvo XC40', 'Volvo XC60', 'Volvo XC90', 'Porsche|Macan', 'Porsche|Cayenne',
    'Range Rover|Evoque', 'Range Rover Sport', 'Jeep|Renegade', 'Jeep|Compass', 'Jeep|Avenger', 'MG ZS', 'Mazda CX-5', 'Mazda CX-30', 'Fiat 500X', 'Suzuki|Vitara',
    'Mini Countryman', 'Alfa Romeo|Stelvio', 'Alfa Romeo|Tonale',
  ],
  tesla: ['Tesla Model 3'],
  utilitaire: [
    'Volkswagen|Transporter', 'Volkswagen|Multivan', 'Volkswagen|Caravelle', 'Renault|Trafic', 'Mercedes Vito', 'Mercedes Classe V', 'Peugeot|Expert',
    'Peugeot|Traveller', 'Citroën|Jumpy', 'Ford Transit Custom', 'Ford|Tourneo Custom', 'Opel|Vivaro', 'Toyota|Proace', 'Fiat|Scudo', 'Nissan|Primastar',
  ],
  // a package of their own, on quote (content/pricing.js, tintOnQuote)
  devis: ['Peugeot|RCZ', 'Tesla Model Y'],
};
