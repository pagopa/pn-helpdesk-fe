import { useState } from 'react';
import { Button, Checkbox, FormControlLabel, Grid, InputAdornment, Stack, Tooltip, Typography } from '@mui/material';
import { CalendarPickerView } from '@mui/lab';
import { format, isSameDay, isBefore, subMonths, isAfter } from 'date-fns';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import TextFieldComponent from '../textField/TextFieldComponent';
import RadioButtonsGroup from '../radioButtonsGroup/RadioButtonsGroup';
import SelectField from '../selectField/SelectField';
import { regex } from '../../helpers/validations';
import DatePickerComponent from '../datePicker/DatePickerComponent';
import DateRangePickerComponent from '../dataRangePicker/DataRangePickerComponent';
import { errorMessages } from '../../helpers/messagesConstants';
import { CapAutocompleteField } from '../capAutocompleteFields/CapAutocompleteField';
import SelectCustomField, { OptionCustom } from '../selectField/SelectCustomField';
import NumberFieldComponent from '../textField/NumberFieldComponent';
import { VisuallyHiddenInput } from '../../helpers/utils';
/**
 * Items for the Tipo Estrazione and their coresponding fields
 */
const MenuItems: { [key: string]: Array<string> } = {
  'Ottieni EncCF': ['ticketNumber', 'taxId', 'piva', 'recipientType'],
  'Ottieni CF': ['personId'],
  'Scarica notifica': ['ticketNumber', 'iun'],
  'Visualizza notifica': ['ticketNumber', 'iun'],
  // use case 9 dissabled for now
  // "Ottieni log completi + organizzazione": ["ticketNumber", "taxId", "Time interval"],
  'Ottieni log completi': ['ticketNumber', 'taxId', 'iun', 'personId'],
  'Ottieni log di processo': ['traceId', 'Time interval'],
  'Ottieni log di sessione': ['ticketNumber', 'jti', 'Time interval', 'deanonimization'],
};

const HelpIconWithTooltip = ({ title }: any) => (
  <Tooltip title={title}>
    <HelpOutlineIcon />
  </Tooltip>
);

/**
 * @typedef {Object} FieldsProps
 */
type FieldsProps = {
  /**
   * the type of the component: "textfield" | "select" | "radioButtons"
   */
  componentType: string;
  /**
   * label to be shown with the field
   */
  label: string;
  placeholder?: string;
  /**
   * items in case the component is select menu
   */
  selectItems?: Array<string>;
  optionItems?: Array<OptionCustom>;
  fsu?: boolean;
  /**
   * if the field is shown or hidden
   */
  hidden: boolean;
  /**
   * name of the component
   */
  name: string;
  /**
   * options in case the component is redionButtons
   */
  options?: Array<{ [key: string]: string }>;
  /**
   * the type of the text field
   */
  type?: string;

  /**
   * validation rules
   */
  rules?: any;
  /**
   * if the component is a calendar, it is its type
   */
  view?: Array<CalendarPickerView>;
  /**
   * the format of the date, if the component is a calendar
   */
  format?: string;
  /**
   * if the field is required
   */
  required?: boolean;
  /**
   * size of the field in percents
   */
  Size?: 'small' | 'medium';
  /**
   * size
   */
  size?: number;
  /**
   * some additional input props for text fields
   */
  inputProps?: object;
  /**
   * some additional input props for text fields
   */
  InputProps?: object;
  /**
   * time interval limit for date ranges
   */
  intervalLimit?: Array<string | number>;
  /**
   * time interval min date
   */
  minDate?: string;
  /**
   * time interval max date
   */
  maxDate?: string;
  /**
   * disabling future for date range pickers
   */
  disableFuture?: boolean;
  /**
   * size for datapicker components input fields
   */
  inputSize?: string;
  /**
   * disabling field
   */
  disabled?: boolean;
};

/**
 * array containing all fields of the app and their neccessary properties
 */
const FieldsProperties: { [key: string]: FieldsProps } = {
  'Tipo Estrazione': {
    name: 'Tipo Estrazione',
    componentType: 'select',
    label: 'Tipo Estrazione',
    hidden: false,
    selectItems: Object.keys(MenuItems),
    size: 3,
  },
  'Ticket Number': {
    name: 'ticketNumber',
    componentType: 'textfield',
    label: 'Numero Ticket',
    hidden: false,
    rules: {
      pattern: {
        value: regex.ALPHA_NUMERIC_WITHOUT_SPECIAL_CHAR_PATTERN,
        message: errorMessages.INCORRECT,
      },
      required: errorMessages.REQUIRED,
    },
    required: false,
  },
  'Codice Fiscale': {
    name: 'taxId',
    componentType: 'textfield',
    label: 'Codice Fiscale',
    hidden: false,
    inputProps: { maxLength: 16, style: { textTransform: 'uppercase' } },
    rules: {
      pattern: {
        value: regex.FISCAL_CODE_PATTERN,
        message: errorMessages.INCORRECT,
      },
      minLength: {
        value: 16,
        message: errorMessages.INCORRECT,
      },
      maxLength: {
        value: 16,
        message: errorMessages.INCORRECT,
      },
      required: errorMessages.REQUIRED,
    },
    required: false,
  },
  'Partita Iva': {
    name: 'piva',
    componentType: 'textfield',
    label: 'Codice Fiscale',
    hidden: true,
    inputProps: { maxLength: 11, style: { textTransform: 'uppercase' } },
    rules: {
      pattern: {
        value: regex.TAX_ID_PATTERN,
        message: errorMessages.INCORRECT,
      },
      minLength: {
        value: 11,
        message: errorMessages.INCORRECT,
      },
      maxLength: {
        value: 11,
        message: errorMessages.INCORRECT,
      },
      required: errorMessages.REQUIRED,
    },
    required: false,
  },
  IUN: {
    name: 'iun',
    componentType: 'textfield',
    label: 'IUN',
    inputProps: { maxLength: 25 },
    size: 4,
    // size: "30%",
    hidden: false,
    rules: {
      required: errorMessages.REQUIRED,
      pattern: {
        value: regex.IUN,
        message: errorMessages.INCORRECT,
      },
    },
    required: false,
  },
  MultipleIun: {
    name: 'multipleIun',
    componentType: 'button',
    label: 'IUN Multipli',
    hidden: false,
    inputProps: { maxLength: 25 },
    size: 4,
    rules: {
      required: errorMessages.REQUIRED,
      validate: (values: Array<string>) =>
        (Array.isArray(values) && values.length > 0 && values.every((iun) => regex.IUN.test(iun))) ||
        errorMessages.INCORRECT,
    }
  },
  'Unique Identifier': {
    name: 'personId',
    componentType: 'textfield',
    label: 'Codice Univoco (uid)',
    hidden: false,
    size: 6,
    // size: "45%",
    rules: {
      pattern: {
        value: regex.UNIQUE_IDENTIFIER_PATTERN,
        message: errorMessages.INCORRECT,
      },
      minLength: {
        value: 1,
        message: errorMessages.UNIQUES_IDENTIFIER_LENGTH,
      },
      maxLength: {
        value: 100,
        message: errorMessages.UNIQUES_IDENTIFIER_LENGTH,
      },
      required: errorMessages.REQUIRED,
    },
    required: false,
  },
  'Codice IPA': {
    name: 'publicAuthorityName',
    componentType: 'textfield',
    label: 'Nome PA',
    hidden: false,
    rules: {
      required: errorMessages.REQUIRED,
    },
    required: false,
  },
  'Trace ID': {
    name: 'traceId',
    componentType: 'textfield',
    label: 'Trace ID',
    hidden: false,
    size: 6,
    // size: "45%",
    rules: {
      required: errorMessages.REQUIRED,
    },
    required: false,
  },
  Month: {
    name: 'referenceMonth',
    componentType: 'datePicker',
    label: 'Mese',
    hidden: false,
    rules: {
      required: errorMessages.REQUIRED,
      valueAsDate: {
        value: true,
        message: errorMessages.INCORRECT,
      },
      validate: {
        required: (value: string) => value !== 'Invalid date' || errorMessages.REQUIRED,
      },
    },
    view: ['month', 'year'],
    type: 'month',
    format: 'yyyy-MM',
    required: false,
  },
  'Month Interval': {
    name: 'monthInterval',
    componentType: 'dateRangePicker',
    label: 'Month interval',
    hidden: false,
    required: false,
    intervalLimit: [1, 'months'],
    format: 'dd-MM-yyyy',
    disableFuture: false,
    size: 7,
    // size: "60%",
    maxDate: format(
      new Date(
        new Date(
          new Date(new Date().setUTCMonth(new Date().getMonth() + 1)).setHours(0, 0, 0, 0)
        ).setUTCDate(0)
      ),
      "yyyy-MM-dd'T'HH:mm:ss.sss'Z'"
    ),
    rules: {
      required: errorMessages.REQUIRED,
      validate: {
        validateInterval: (dates: Array<any>) => {
          const startDate = new Date(dates[0]);
          const endDate = new Date(dates[1]);
          // the end date should be the 1st of the next month of start date or before that;
          // two dates need to be in the same month
          const maxDate = new Date(
            new Date(new Date(startDate).setUTCDate(2)).setUTCMonth(startDate.getUTCMonth() + 1)
          );
          return isBefore(endDate, maxDate) || errorMessages.ONE_MONTH_INTERVAL;
        },
        checkDates: (dates: Array<any>) => checkDt(dates),
      },
    },
  },
  jti: {
    name: 'jti',
    componentType: 'textfield',
    label: 'Identificativo di sessione (jti)',
    hidden: false,
    size: 5,
    // size: "35%",
    rules: {
      required: errorMessages.INCORRECT_JTI,
      pattern: {
        value: regex.JTI,
        message: errorMessages.INCORRECT_JTI,
      },
      maxLength: {
        value: 60,
        message: errorMessages.MAX_LENGTH(60),
      },
    },
  },
  'Time interval': {
    name: 'Time interval',
    componentType: 'dateRangePicker',
    label: 'Time interval',
    hidden: false,
    required: false,
    intervalLimit: [3, 'months'],
    size: 7,
    // size: "60.5%",
    disableFuture: true,
    rules: {
      required: errorMessages.REQUIRED,
      validate: {
        validateInterval: (dates: Array<any>) => {
          const startDate = new Date(dates[0]);
          const endDate = new Date(dates[1]);
          const minStartDate = subMonths(endDate, 3);
          return (
            isAfter(startDate, minStartDate) ||
            isSameDay(startDate, minStartDate) ||
            errorMessages.DATES_INTERVAL
          );
        },
        checkDates: (dates: Array<any>) => checkDt(dates),
      },
    },
  },
  'Date Picker': {
    name: 'Date Picker',
    componentType: 'datePicker',
    label: 'Date',
    hidden: false,
    type: 'date',
    rules: {
      required: errorMessages.REQUIRED,
      valueAsDate: {
        value: true,
        message: errorMessages.INCORRECT,
      },
    },
    view: ['day'],
    format: 'yyyy-MM-dd',
    required: false,
  },
  'Person Radio Buttons': {
    name: 'recipientType',
    componentType: 'radioButtons',
    label: 'Tipo personale',
    hidden: false,
    rules: {
      required: errorMessages.REQUIRED,
    },
    options: [
      {
        option: 'Persona Fisica',
        value: 'PF',
      },
      {
        option: 'Persona Giuridica',
        value: 'PG',
      },
    ],
  },
  'Deanonymization Checkbox': {
    name: 'deanonimization',
    componentType: 'checkbox',
    label: 'Deanonimizzazione dati',
    hidden: false,
  },
  email: {
    name: 'email',
    componentType: 'textfield',
    label: 'Email',
    hidden: false,
    rules: {
      required: errorMessages.INCORRECT_EMAIL,
      pattern: {
        value: regex.EMAIL,
        message: errorMessages.INCORRECT_EMAIL,
      },
    },
  },
  password: {
    name: 'password',
    componentType: 'textfield',
    label: 'Password',
    hidden: false,
    type: 'password',
    rules: {
      required: errorMessages.INCORRECT_PASSWORD,
      pattern: {
        value: regex.PASSWORD,
        message: errorMessages.INCORRECT_PASSWORD,
      },
    },
  },
  'Nome aggregazione': {
    name: 'name',
    componentType: 'textfield',
    label: 'Nome aggregazione',
    hidden: false,
  },
  'Nome PA': {
    name: 'name',
    componentType: 'textfield',
    label: 'Nome PA',
    hidden: false,
    rules: {
      minLength: {
        value: 3,
        message: errorMessages.MIN_LENGTH(3),
      },
    },
  },
  'Nome ListaPa': {
    name: 'paName',
    componentType: 'textfield',
    label: 'Nome PA',
    hidden: false,
    Size: 'small',
    size: 10,
  },
  'Nome Aggregazione': {
    name: 'name',
    componentType: 'textfield',
    label: 'Nome Aggregazione',
    hidden: false,
    rules: {
      required: errorMessages.REQUIRED,
    },
    size: 3,
  },
  'Descrizione Aggregazione': {
    name: 'description',
    componentType: 'textfield',
    label: 'Descrizione Aggregazione',
    hidden: false,
    size: 9,
  },
  'Usage Plan': {
    name: 'usagePlanName',
    componentType: 'select',
    label: 'Usage Plan',
    hidden: false,
    rules: {
      required: errorMessages.REQUIRED,
    },
    selectItems: [],
    size: 4,
  },
  Rate: {
    name: 'rate',
    componentType: 'textfield',
    label: 'Rate',
    // size: 3,
    hidden: false,
    InputProps: {
      endAdornment: (
        <InputAdornment position="end">
          <HelpIconWithTooltip title="Numero di richieste permesse al secondo" />
        </InputAdornment>
      ),
    },
    disabled: true,
    size: 4,
  },
  Burst: {
    name: 'burst',
    componentType: 'textfield',
    label: 'Burst',
    hidden: false,
    InputProps: {
      endAdornment: (
        <InputAdornment position="end">
          <HelpIconWithTooltip title="Numero di richieste permesse in concorrenza" />
        </InputAdornment>
      ),
    },
    disabled: true,
    size: 4,
  },
};

/**
 * @typedef {Object} Props
 */
type Props = {
  field: FieldsProps;
  onChange?: any;
  value?: any;
  onBlur?: any;
  error?: any;
};

const checkDt = (dates: Array<any>) => {
  const startDate = new Date(dates[0]);
  const endDate = new Date(dates[1]);
  return isBefore(startDate, endDate) || isSameDay(startDate, endDate) || errorMessages.DATES_ORDER;
};

/**
 * Generating different components by specific properties
 * @component
 * @param {Props} props
 */
const FormField = ({ field, onChange, value, onBlur, error }: Props) => {
  const componentType: string = field.componentType;
  /*   const [primaColonna, setPrimaColonna] = useState<Array<string>>([]);
   */
  const [fileName, setFileName] = useState<string>('');

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) { return; }
    setFileName(file.name);

    const text = await file.text();

    onChange(text
      .split(/\r?\n/)
      .map((riga) => {
        const primaCella = riga.split(/[;,]/)[0];
        return primaCella.replace(/^"|"$/g, '').trim();
      })
      .filter((valore) => valore !== ''));
    onBlur?.();
  };
  return (
    <Grid item container>
      {componentType === 'textfield' && (
        <TextFieldComponent
          error={error}
          value={value}
          onChange={onChange}
          field={field}
          onBlur={onBlur}
        />
      )}
      {componentType === 'button' && (
        <Stack direction="row" spacing={1} alignItems="center">
          <Button component="label" variant="contained" startIcon={<CloudUploadIcon />} size="large" sx={{ whiteSpace: 'nowrap' }}>
            Carica file
            <VisuallyHiddenInput
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
            />
          </Button>
          {fileName && <Typography variant="body2">{fileName}</Typography>}
        </Stack>
      )}
      {componentType === 'select' && (
        <SelectField value={value} field={field} onChange={onChange} />
      )}
      {componentType === 'selectCustom' && (
        <SelectCustomField keySelected={value} field={field} onChange={onChange} />
      )}
      {componentType === 'radioButtons' && (
        <RadioButtonsGroup value={value} field={field} onChange={onChange} />
      )}
      {componentType === 'checkbox' && (
        <FormControlLabel
          label={field.label}
          control={<Checkbox value={value} onChange={onChange} />}
        />
      )}
      {componentType === 'datePicker' && (
        <DatePickerComponent onBlur={onBlur} field={field} onChange={onChange} value={value} />
      )}
      {componentType === 'dateRangePicker' && (
        <DateRangePickerComponent
          field={field}
          onBlur={onBlur}
          // eslint-disable-next-line
          required={field.required!}
          onChange={onChange}
          intervalLimit={field.intervalLimit}
          error={error}
          datePickers={[
            {
              label: 'Dal',
              view: ['day'],
              value: Array.isArray(value) ? value[0] : '',
            },
            {
              label: 'Al',
              view: ['day'],
              value: Array.isArray(value) ? value[1] : '',
            },
          ]}
        />
      )}
      {componentType === 'capAutocomplete' && (
        <CapAutocompleteField
          field={field}
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          required={field.required!}
          onChange={onChange}
          error={error}
          value={value}
        />
      )}
      {componentType === 'numberField' && (
        <NumberFieldComponent
          error={error}
          value={value}
          onChange={onChange}
          field={field}
          onBlur={onBlur}
        />
      )}
    </Grid>
  );
};

export { MenuItems, FormField, FieldsProperties };
export type { FieldsProps };
