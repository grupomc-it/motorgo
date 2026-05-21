
-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Vehicles
CREATE TABLE public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  version TEXT,
  year INT NOT NULL,
  price BIGINT NOT NULL,
  mileage INT NOT NULL DEFAULT 0,
  fuel TEXT NOT NULL DEFAULT 'Bencina',
  transmission TEXT NOT NULL DEFAULT 'Manual',
  body_type TEXT NOT NULL DEFAULT 'Sedán',
  color TEXT,
  region TEXT,
  city TEXT,
  condition TEXT NOT NULL DEFAULT 'Usado', -- 'Nuevo' | 'Usado'
  description TEXT,
  status TEXT NOT NULL DEFAULT 'sold', -- 'available' | 'sold'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Vehicles are viewable by everyone" ON public.vehicles FOR SELECT USING (true);
CREATE POLICY "Users can create vehicles" ON public.vehicles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own vehicles" ON public.vehicles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own vehicles" ON public.vehicles FOR DELETE USING (auth.uid() = user_id);

-- Photos
CREATE TABLE public.vehicle_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.vehicle_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Photos viewable by everyone" ON public.vehicle_photos FOR SELECT USING (true);
CREATE POLICY "Owners can insert photos" ON public.vehicle_photos FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.vehicles v WHERE v.id = vehicle_id AND v.user_id = auth.uid())
);
CREATE POLICY "Owners can delete photos" ON public.vehicle_photos FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.vehicles v WHERE v.id = vehicle_id AND v.user_id = auth.uid())
);

-- Enforce max 8 photos per vehicle
CREATE OR REPLACE FUNCTION public.enforce_photo_limit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.vehicle_photos WHERE vehicle_id = NEW.vehicle_id) >= 8 THEN
    RAISE EXCEPTION 'Máximo 8 fotos por publicación';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_photo_limit BEFORE INSERT ON public.vehicle_photos
FOR EACH ROW EXECUTE FUNCTION public.enforce_photo_limit();

-- Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('vehicle-photos', 'vehicle-photos', true);
CREATE POLICY "Public can view vehicle photos" ON storage.objects FOR SELECT USING (bucket_id = 'vehicle-photos');
CREATE POLICY "Authenticated can upload vehicle photos" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'vehicle-photos' AND auth.role() = 'authenticated');
CREATE POLICY "Users delete own vehicle photos" ON storage.objects FOR DELETE
  USING (bucket_id = 'vehicle-photos' AND owner = auth.uid());

-- Seed 15 demo vehicles (sold) without owner
INSERT INTO public.vehicles (brand, model, version, year, price, mileage, fuel, transmission, body_type, color, region, city, condition, description, status) VALUES
('Toyota','Yaris','XLS 1.5','2022',11990000,28000,'Bencina','Automática','Hatchback','Blanco','Metropolitana','Santiago','Usado','Mantenciones al día, único dueño.','sold'),
('Hyundai','Tucson','GLS 2.0','2021',16990000,45000,'Diésel','Automática','SUV','Gris','Metropolitana','Las Condes','Usado','SUV familiar full equipo.','sold'),
('Kia','Sportage','EX 2.0','2023',19990000,15000,'Bencina','Automática','SUV','Negro','Valparaíso','Viña del Mar','Usado','Como nuevo, garantía vigente.','sold'),
('Mazda','CX-5','R 2.0','2020',17500000,62000,'Bencina','Automática','SUV','Rojo','Metropolitana','Providencia','Usado','Excelente estado.','sold'),
('Chevrolet','Sail','LT 1.5','2019',6990000,89000,'Bencina','Manual','Sedán','Plata','Biobío','Concepción','Usado','Ideal primer auto.','sold'),
('Nissan','Versa','Sense 1.6','2022',10990000,31000,'Bencina','Manual','Sedán','Azul','Metropolitana','Maipú','Usado','Económico y confiable.','sold'),
('Suzuki','Swift','GLX 1.2','2021',9490000,42000,'Bencina','Automática','Hatchback','Rojo','Metropolitana','Ñuñoa','Usado','Bajo consumo.','sold'),
('Peugeot','208','Active 1.2','2023',12490000,9000,'Bencina','Manual','Hatchback','Blanco','Metropolitana','Santiago','Nuevo','Cero kilómetros con garantía.','sold'),
('Ford','Ranger','XLT 3.2','2020',22990000,78000,'Diésel','Automática','Camioneta','Gris','Antofagasta','Antofagasta','Usado','4x4, lista para trabajo o aventura.','sold'),
('Volkswagen','Golf','GTI 2.0T','2019',15990000,55000,'Bencina','Automática','Hatchback','Negro','Metropolitana','Vitacura','Usado','Deportivo full equipo.','sold'),
('Mitsubishi','Outlander','GLS 2.4','2018',13990000,98000,'Bencina','Automática','SUV','Blanco','Metropolitana','La Florida','Usado','7 asientos.','sold'),
('Renault','Kwid','Iconic 1.0','2023',7990000,12000,'Bencina','Manual','Hatchback','Naranjo','Metropolitana','Santiago','Nuevo','Crossover urbano nuevo.','sold'),
('Honda','Civic','EX 1.5T','2021',18990000,38000,'Bencina','Automática','Sedán','Gris','Metropolitana','Las Condes','Usado','Versión turbo, impecable.','sold'),
('Subaru','Forester','XS 2.0','2020',17990000,67000,'Bencina','Automática','SUV','Verde','Los Lagos','Puerto Montt','Usado','AWD ideal para sur.','sold'),
('BMW','320i','Sport Line','2019',23990000,71000,'Bencina','Automática','Sedán','Negro','Metropolitana','Vitacura','Usado','Premium, mantenciones BMW.','sold');
