export interface Ejemplar {
    codinv: number
    disponible: number
    estado: number
    codt: number
    perResp: string
    perAnula: string | null
}

export interface EjemplarLibre {
    codinv: number
    titulo: string
}
