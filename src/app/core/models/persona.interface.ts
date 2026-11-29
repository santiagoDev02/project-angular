export interface Telefono {
    numero: string
}

export interface Persona {
    codper: number
    nombre: string
    ap: string
    am: string
    genero: string
    estado: number
    tipoper: string
    foto: string | null
    datos?: { ci: number } | null
    telefonos?: Telefono[]
    login?: string | null
}

export interface PaginaPersonas {
    content: Persona[]
    pagina: number
    totalPaginas: number
    totalElementos: number
}
