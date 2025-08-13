-- Environmental Data Table for Real-time Metrics
CREATE TABLE IF NOT EXISTS environmental_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  city VARCHAR(50) NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster city-based queries
CREATE INDEX IF NOT EXISTS idx_environmental_data_city ON environmental_data(city);
CREATE INDEX IF NOT EXISTS idx_environmental_data_updated_at ON environmental_data(updated_at);

-- Create unique constraint to prevent duplicate entries for same city
CREATE UNIQUE INDEX IF NOT EXISTS idx_environmental_data_city_unique ON environmental_data(city);

-- Enable Row Level Security
ALTER TABLE environmental_data ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access
CREATE POLICY "Environmental data is publicly readable" ON environmental_data
  FOR SELECT USING (true);

-- Create policy for authenticated users to insert/update
CREATE POLICY "Authenticated users can insert environmental data" ON environmental_data
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update environmental data" ON environmental_data
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_environmental_data_updated_at
  BEFORE UPDATE ON environmental_data
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert initial data for all cities
INSERT INTO environmental_data (city, data) VALUES
('thane', '{
  "aqi": {"value": 85, "category": "Moderate"},
  "temperature": 28,
  "humidity": 65,
  "pressure": 1013,
  "windSpeed": 12,
  "uvIndex": 6,
  "rainChance": 25,
  "co2": 450
}'),
('borivali', '{
  "aqi": {"value": 75, "category": "Moderate"},
  "temperature": 27,
  "humidity": 70,
  "pressure": 1015,
  "windSpeed": 10,
  "uvIndex": 5,
  "rainChance": 30,
  "co2": 420
}'),
('pune', '{
  "aqi": {"value": 95, "category": "Moderate"},
  "temperature": 26,
  "humidity": 60,
  "pressure": 1010,
  "windSpeed": 15,
  "uvIndex": 7,
  "rainChance": 20,
  "co2": 480
}'),
('nashik', '{
  "aqi": {"value": 70, "category": "Moderate"},
  "temperature": 25,
  "humidity": 55,
  "pressure": 1012,
  "windSpeed": 8,
  "uvIndex": 6,
  "rainChance": 15,
  "co2": 400
}'),
('kharghar', '{
  "aqi": {"value": 80, "category": "Moderate"},
  "temperature": 29,
  "humidity": 75,
  "pressure": 1014,
  "windSpeed": 14,
  "uvIndex": 8,
  "rainChance": 35,
  "co2": 460
}'),
('panvel', '{
  "aqi": {"value": 90, "category": "Moderate"},
  "temperature": 30,
  "humidity": 80,
  "pressure": 1011,
  "windSpeed": 11,
  "uvIndex": 7,
  "rainChance": 40,
  "co2": 470
}')
ON CONFLICT (city) DO UPDATE SET
  data = EXCLUDED.data,
  updated_at = NOW();
