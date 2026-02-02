import { supabase } from './supabaseClient';

// Ya no necesitamos STORAGE_KEY ni defaultRooms porque los datos están en la nube

export const getHabitaciones = async () => {
  try {
    const { data, error } = await supabase
      .from('habitaciones')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Error al obtener habitaciones:", error.message);
    return []; // Retornamos un array vacío para que la app no explote
  }
};

export const saveHabitaciones = async (habitaciones) => {
  // Nota: En una DB real, normalmente insertamos de a una, 
  // pero si tu lógica actual envía todo el array, usamos 'upsert'
  const { error } = await supabase
    .from('habitaciones')
    .upsert(habitaciones);

  if (error) console.error("Error al guardar habitaciones:", error.message);
};

export const updateDisponibilidad = async (id, disponible) => {
  try {
    const { error } = await supabase
      .from('habitaciones')
      .update({ disponible })
      .eq('id', id);

    if (error) throw error;
  } catch (error) {
    console.error("Error al actualizar disponibilidad:", error.message);
  }
};

