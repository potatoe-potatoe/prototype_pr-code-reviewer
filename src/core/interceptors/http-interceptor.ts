import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

export const httpInterceptor: HttpInterceptorFn = (req, next) => {
  // Apply headers for ADO
  if (req.url.startsWith(environment.ado.proxyUrl)) {
    const authToken = btoa(`:${environment.ado.pat}`);
    const authReq = req.clone({
      setHeaders: {
        'Authorization': `Basic ${authToken}`,
        'Accept': 'application/json'
      }
    });
    return next(authReq);
  }

  // Pass the request without changes
  return next(req);
};
