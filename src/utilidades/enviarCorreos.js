import { AppError } from './AppError.js';
import { Resend } from 'resend';


const resend = new Resend(process.env.RESEND_API_KEY);

export const enviarCorreo = async ({ para, asunto, html, texto }) => {

  // Si no se hacen las instalaciones del dominio, para debe ser el email con el que se abrió cuenta en resend

      const { data, error } = await resend.emails.send({
        from: 'Aurora Studio <process.env.EMAIL_FROM>',
        to: [para],
        replyTo: 'process.env.EMAIL_FROM',
        subject: asunto,
        html: html,
        text:texto
      });

      if (error) {
        return console.error({ error });
      }


};
