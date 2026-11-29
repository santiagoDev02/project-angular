export interface DetallePrestamo {
    codinv: number
    titulo: string
    estado: number
}

export interface Prestamo {
    codp: number
    fecha: string
    fini: string
    ffin: string
    tipopres: number
    estado: number
    ci: number
    estudiante: string
    login: string
    pendientes: number
    totalEjemplares: number
    detalle: DetallePrestamo[] | null
}

export interface PrestamoRequest {
    fecha: string
    fini: string
    ffin: string
    tipopres: number
    ci: number
    ejemplares: number[]
}

export interface Estudiante {
    ci: number
    nombre: string
}

export interface FiltroPrestamos {
    fini: string
    ffin: string
    estudiante: string
    codinv?: string
    estado: string
    situacion?: string
}
