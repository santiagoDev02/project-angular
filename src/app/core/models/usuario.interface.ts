import { Persona } from './persona.interface';
import { Rol } from './rol.interface';

export interface Usuario {
  username: string;
  estado: number;
  personas: Persona;
  listaRoles: Rol[];
}