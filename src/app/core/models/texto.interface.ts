import { Area } from './area.interface'
import { Editorial } from './editorial.interface'
import { Autor } from './autor.interface'
import { Tipo } from './tipo.interface'

export interface Tipotex {
    tipo: Tipo
    docum: string | null
}

export interface Texto {
    codt: number
    titulo: string
    resumen: string | null
    isbn: string | null
    edicion: number | null
    fechapub: string | null
    estado: number
    area: Area
    editorial: Editorial
    autores: Autor[]
    tipos: Tipotex[]
}

export interface TextoRequest {
    titulo: string
    resumen: string | null
    isbn: string | null
    edicion: number | null
    fechapub: string | null
    coda: number
    code: number
    codtipo: number
    autores: number[]
}
