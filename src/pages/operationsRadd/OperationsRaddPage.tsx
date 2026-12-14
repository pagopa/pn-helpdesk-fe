import React, { useEffect, useState } from 'react';
import { Button, FormControl, InputLabel, MenuItem, Select, Stack } from '@mui/material';
import MainLayout from '../mainLayout/MainLayout';

type Operation = 'carica-dati' | 'download-dati';

const OperationsRaddPage = () => {
    const [operation, setOperation] = useState<Operation>('carica-dati');

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        // Handle form submission logic here
    };
    useEffect(() => {
        // Fetch data or perform any necessary operations when the component mounts
        handleSubmit(new Event('submit') as unknown as React.FormEvent<HTMLFormElement>);
    }, []);

    return (
        <MainLayout>
            <form onSubmit={handleSubmit}>
                <Stack
                    direction="row"
                    spacing={2}
                    alignItems="flex-start"
                    justifyContent="center"
                    sx={{ width: '100%', minHeight: '60vh' }}
                >
                    <FormControl sx={{ minWidth: 200 }} >
                        <InputLabel id="operation-label">Operazione</InputLabel>
                        <Select
                            labelId="operation-label"
                            value={operation}
                            label="Operazione"
                            onChange={(event) => setOperation(event.target.value as Operation)}
                        >
                            <MenuItem value="carica-dati">Carica dati</MenuItem>
                            <MenuItem value="download-dati">Download dati</MenuItem>
                        </Select>
                    </FormControl>

                    <Button type="submit" variant="contained" size="large" >
                        Scarica DB
                    </Button>

                </Stack>
            </form>
        </MainLayout>
    );
};

export default OperationsRaddPage;
