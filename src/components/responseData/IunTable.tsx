import React from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Button,
    Typography,
} from '@mui/material';

interface IunTableProps {
    /** Array di stringhe (es. gli IUN estratti dal CSV) */
    items: Array<string>;
    /** Callback opzionale eseguita al click sul pulsante "Dettaglio" */
    onDettaglioClick?: (iun: string) => void;
}

export const IunTable: React.FC<IunTableProps> = ({ items, onDettaglioClick }) => {
    if (!items || items.length === 0) {
        return (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Nessun elemento presente.
            </Typography>
        );
    }

    return (
        <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
            <Table size="small" aria-label="tabella iun">
                <TableHead>
                    <TableRow sx={{ backgroundColor: 'action.hover' }}>
                        <TableCell sx={{ fontWeight: 'bold' }}>IUN</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 'bold' }}>
                            Azioni
                        </TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {items.map((iun, idx) => (
                        <TableRow
                            key={iun + '-' + `${idx}`}
                            sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                        >
                            <TableCell component="th" scope="row">
                                {iun}
                            </TableCell>
                            <TableCell align="right">
                                <Button
                                    variant="outlined"
                                    size="small"
                                    onClick={() => onDettaglioClick?.(iun)}
                                >
                                    Dettaglio
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );
};

export default IunTable;
