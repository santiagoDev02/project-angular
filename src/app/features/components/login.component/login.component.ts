import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { LoginService } from '../../../core/services/login/login.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login.component',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly apiService = inject(LoginService)
  regForm: FormGroup

  constructor(private router: Router) {
    this.regForm = new FormGroup(
      {
        username: new FormControl(''),
        password: new FormControl('')
      }
    )
  }

  enviarDatosLogin(){
    console.log('¡El botón funciona! Datos del formulario:', this.regForm.value);
    let user: string = this.regForm.get('username')?.value
    let password: string = this.regForm.get('password')?.value

    console.log('Este es el usuario: ' + user + ' y este esta es la contrasenia: ' + password)
    this.apiService.getLogin(user, password).subscribe({
      next: (data: any) => {
        console.log('Respuesta del servidor: ', data)
        if(data.jwt){
          this.apiService.setCurrentLocal('currentUser', data)
          console.log(data)
          this.router.navigate([''])
        }else{
          console.log("error")
        }
        console.log('No hay ningun dato')
      },
      error: (error: any) => {

        console.error('¡Ocurrió un error con el API!', error);
      }
    })
  }
}
