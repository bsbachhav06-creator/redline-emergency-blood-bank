from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """Wrap DRF errors in the envelope expected by the frontend apiClient."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    detail = response.data
    message = 'Request failed.'
    code = f'HTTP_{response.status_code}'

    if isinstance(detail, dict):
        if 'detail' in detail:
            message = str(detail['detail'])
        elif 'error' in detail and isinstance(detail['error'], dict):
            return response
        else:
            first_key = next(iter(detail), None)
            if first_key:
                first_val = detail[first_key]
                if isinstance(first_val, list) and first_val:
                    message = f'{first_key}: {first_val[0]}'
                else:
                    message = f'{first_key}: {first_val}'
    elif isinstance(detail, list) and detail:
        message = str(detail[0])

    response.data = {
        'error': {
            'code': code,
            'message': message,
            'details': detail if isinstance(detail, dict) else {'detail': detail},
        }
    }
    return response
